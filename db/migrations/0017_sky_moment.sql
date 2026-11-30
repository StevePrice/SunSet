ALTER TABLE "entries" ADD COLUMN "sky_moment" text DEFAULT 'sunset' NOT NULL;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "sky_moment_source" text DEFAULT 'default' NOT NULL;--> statement-breakpoint
-- Entries saved before sunrises existed are labeled once, the same way as new ones (PRD 6.11a,
-- src/lib/sky-moment.ts): before solar noon where the photo was taken is a sunrise; without a place,
-- before 12 noon in the entry's time zone. A date within two minutes of when the entry was saved
-- means the photo had no time (the app used "now"), so it stays a sunset.
WITH solar AS (
	SELECT
		id,
		abs(extract(epoch FROM taken_at - created_at)) < 120 AS no_time,
		CASE WHEN location IS NULL THEN NULL ELSE
			mod(mod(
				(extract(epoch FROM taken_at)::numeric % 86400) / 3600
				+ ST_X(location)::numeric / 15
				+ (
					9.87 * sin(4 * pi() * (extract(doy FROM taken_at AT TIME ZONE 'UTC') - 81) / 365)
					- 7.53 * cos(2 * pi() * (extract(doy FROM taken_at AT TIME ZONE 'UTC') - 81) / 365)
					- 1.5 * sin(2 * pi() * (extract(doy FROM taken_at AT TIME ZONE 'UTC') - 81) / 365)
				)::numeric / 60,
			24) + 24, 24)
		END AS solar_hour,
		CASE WHEN time_zone IS NULL THEN NULL ELSE extract(hour FROM taken_at AT TIME ZONE time_zone) END AS clock_hour
	FROM entries
	WHERE sky_moment_source = 'default'
)
UPDATE entries e SET
	sky_moment = CASE
		WHEN s.no_time THEN 'sunset'
		WHEN s.solar_hour IS NOT NULL THEN CASE WHEN s.solar_hour < 12 THEN 'sunrise' ELSE 'sunset' END
		WHEN s.clock_hour IS NOT NULL THEN CASE WHEN s.clock_hour < 12 THEN 'sunrise' ELSE 'sunset' END
		ELSE 'sunset'
	END,
	sky_moment_source = CASE
		WHEN s.no_time OR (s.solar_hour IS NULL AND s.clock_hour IS NULL) THEN 'default'
		ELSE 'time'
	END
FROM solar s
WHERE e.id = s.id;
