import type { Metadata } from "next";
import { PUBLIC_ROBOTS } from "@/lib/site";
import Link from "next/link";
import { CONTACT_EMAIL, LegalPage, List, OPERATOR, Section } from "@/components/legal-page";
import { exploreIsOpen } from "@/lib/explore-access";

export const metadata: Metadata = { title: "Privacy policy · Sunset Soul", robots: PUBLIC_ROBOTS, alternates: { canonical: "/privacy" } };

// Written from what the app does today (Phase 7a). Keep it in step: a new kind of data, a new
// service that receives data, or a new cookie means a change here. The Explore parts
// (sunset-soul-privacy-updates.md, Part 2) show once Explore is open to everyone (EXPLORE_OPEN).
export default async function PrivacyPage() {
  const explore = await exploreIsOpen();
  return (
    <LegalPage title="Privacy policy">
      <p>
        Sunset Soul is a private journal for the sunsets that move you. This policy explains what we keep, why, who
        else handles it, and how you can download or delete it. Sunset Soul is run by {OPERATOR} (&ldquo;we&rdquo;).
      </p>

      <Section title="The short version">
        <List>
          <li>
            {explore
              ? "Your Journal is private. Nobody else sees a sunset unless you share it with a link or post it on Explore."
              : "Your Journal is private. Nobody sees a sunset unless you make a link and send it."}
          </li>
          <li>We don&apos;t sell your data, and there are no ads.</li>
          <li>Your recordings stay private. Friends hear one only if you choose With my voice when you share.</li>
          <li>Friends see a town name, never the exact spot where you took the photo.</li>
          <li>You can download everything, or delete your account and all of it, from You at any time.</li>
        </List>
      </Section>

      <Section title="What we keep">
        <p>
          <strong>Your account:</strong> your email address and first name. If you use a password, we store only a
          scrambled (hashed) version of it. If you sign in with Google or Apple, we receive your name and email from them.
        </p>
        <p>
          <strong>Your sunsets:</strong> the photos you add, their date, and the place. Before a photo leaves your
          phone it is resized and re-saved, which removes its hidden details (such as the camera and GPS data). If the
          photo had a location, we show it to you first; you can remove it before saving. We keep the location to name
          the nearest town, and the town name is what anyone else would see.
        </p>
        <p>
          <strong>Your stories:</strong> the words you type, your voice recordings, their transcripts, titles, and the
          answers you give to story questions.
        </p>
        <p>
          <strong>Who&apos;s in a sunset:</strong> names you add to a photo (&ldquo;Steve&rdquo;, &ldquo;The grandkids&rdquo;).
          Only you see them. We never recognise faces: the scorer only notices whether people are in a photo, and you
          decide who they are.
        </p>
        <p>
          <strong>Scores and levels:</strong> each photo&apos;s scores and its level (Everyday, Special, Extraordinary or
          Once in a Lifetime), what the scorer noticed about it, including whether people appear in it and roughly how
          many, and any sign of an occasion or special place (such as a wedding dress or a mountaintop). If your story
          shows the sunset was a special moment, we keep a short line saying why. We don&apos;t recognise who anyone is.
        </p>
        <p>
          <strong>Friends who react:</strong> when someone reacts to a sunset you shared, we keep the first name they type,
          their reactions, any note they leave and anything they add to the story (typed, or a recording of up to a
          minute with its transcript), and give their browser a cookie so they aren&apos;t asked again. They don&apos;t
          need an account. Only the person who shared the sunset can read or hear what they add, and can remove it.
        </p>
        {explore && (
          <p>
            <strong>On Explore:</strong> the sunsets you post, your reactions to other people&apos;s sunsets, who
            you&apos;ve blocked, and any reports you send. Everyone, including the person who posted, sees how many
            people reacted to a sunset, but never who. The person who posted it isn&apos;t told who reported it, and
            nobody is told that you blocked them.
          </p>
        )}
        <p>
          <strong>Security and limits:</strong> for each signed-in session, the IP address and browser it came from, and
          short-lived counts of requests from an IP address to stop abuse. Our hosting provider keeps request logs for a
          few days to find errors.
        </p>
        <p>
          <strong>How the app is used:</strong> events such as &ldquo;a sunset was saved&rdquo; or &ldquo;a shared sunset was
          opened&rdquo;, with yes/no facts like whether it has a story. These are linked to a random account number, not
          your name or email, and never include your photos, words, recordings or places. We use them to see which parts
          of Sunset Soul help people, and to compare how sunsets with and without people are shared. On our homepage we
          also note the campaign name if you came from one of our links, and the website that linked to us (its name
          only, never the page).
        </p>
      </Section>

      <Section title="How we use it">
        <List>
          <li>To keep your Journal and show it to you.</li>
          <li>To score your photos and give them a level, and, when you ask, to help write your story.</li>
          <li>To show a sunset to the people you send its link to.</li>
          {explore && <li>To show the sunsets you post to people signed in to Sunset Soul, and to check reports.</li>}
          <li>
            To email you when family or friends respond to a sunset you shared, only if you said yes. It&apos;s one email a
            day at most, and you can turn it off at any time.
          </li>
          <li>
            To email you when someone starts their own Journal with sunsets you shared with them, or sends you a sunset (one
            email a day at most). You can turn this off at any time.
          </li>
          <li>To sign you in and send account emails (sign-in links, verification, password reset).</li>
          <li>To keep the service safe, fix problems and decide what to improve.</li>
        </List>
      </Section>

      <Section title="AI">
        <p>
          Every photo you save is sent to an AI model to score it and set its level. When you save your story or the
          names in a photo, your story and those names are sent to an AI model to see whether the sunset was a special
          moment, which can move it up a level. When you use story help (questions, transcripts, tidying or writing your
          story), your photo, recordings and words are sent to AI models too. A sunset a friend sends you is sent to an
          AI model for the check described below, and a recording of its story is turned into words. We use Anthropic&apos;s Claude and
          Cloudflare Workers AI. Under their terms for businesses, they don&apos;t use what we send to train their models.
          You can turn AI story help off in You; then your story isn&apos;t sent for the special-moment check either, and
          typing your own story never needs it.
        </p>
      </Section>

      <Section title="Who else handles your data">
        <p>We use these providers to run Sunset Soul. Each handles data only to provide its service to us:</p>
        <List>
          <li>
            <strong>Cloudflare</strong>: runs the app, stores photos and recordings, sends email, transcribes speech, and
            stores database backups.
          </li>
          <li>
            <strong>DigitalOcean</strong>: hosts the database server.
          </li>
          <li>
            <strong>Anthropic</strong>: the Claude AI models, for scores, levels, story help and checking sunsets friends send you.
          </li>
          <li>
            <strong>PostHog</strong>: the usage events described above.
          </li>
          <li>
            <strong>Google or Apple</strong>, only if you choose to sign in with them.
          </li>
        </List>
        <p>
          Some of these providers are in other countries, including the United States. We&apos;d share data with anyone
          else only if the law requires it, or to protect people from harm.
        </p>
      </Section>

      <Section title="What friends see when you share">
        <p>
          A share link shows the photo, its title and story, the date and the town to anyone who has the link. It never
          shows your exact location or your email, and plays your recording only if you chose With my voice for
          that link. When you send a sunset to someone you named in the photo, their link greets them by name; the names
          on your other sunsets stay private. When you send someone all your sunsets together, one link shows the sunsets
          you left checked, the same way (the photos, titles, stories, dates and towns, and your voice only if you chose
          With my voice); it greets that person by name, and you can stop sharing it at any time.
          What friends add to the story comes only to you; other friends never see it.
          You choose the place name friends see, and you can
          stop sharing at any time; the link then stops working. Shared pages are hidden from search engines.
        </p>
        <p>
          When someone you sent a sunset to by name starts their own Journal from that link, the sunsets you sent to
          that name (and the ones in a set you sent them) are shown to them, and they choose which to keep. Each one they
          keep is copied into their Journal: the photo, title, date, town, Sunrise or Sunset, your story, your voice only
          where you chose With my voice, and what they added to the story. Never your exact location, the names on your
          sunsets, other friends&apos; replies or the score. The copy is theirs: it stays if you later delete your sunset
          or stop sharing.
        </p>
        <p>
          Anyone with your link can send you a sunset of their own, with its story, without an account. Only you see
          it. Before we keep the photo, we check that it&apos;s a sunset or sunrise and safe to send, and we remove its
          details, including where it was taken; we keep only the time it was taken and the sender&apos;s time zone.
          It stays with you if you later delete your sunset or stop sharing. If the person who sent it saves it to their own
          Journal, they keep their own copy, and they see the reactions you gave it.
        </p>
      </Section>

      {explore && (
        <Section title="What people see when you post on Explore">
          <p>
            Explore is a page where people signed in to Sunset Soul can see sunsets that others chose to post. Nothing
            appears there unless you tap Post to Sunset Soul.
          </p>
          <p>
            A post shows the photo, its title and date, your first name and the town. It shows your written story only if
            you choose to include it. It never shows your exact location, your email, your voice recording, the names you
            added to the photo, or its level or score.
          </p>
          <p>
            Before a photo is posted, AI checks whether it&apos;s a sunset or sunrise, whether it&apos;s safe to show, and
            whether it may show people or a child. We don&apos;t allow photos of children, and we never recognize who
            anyone is. If a photo is held back and you ask us to look again, Steve or Louise will look at it.
          </p>
          <p>
            You can remove a post at any time, and it stays in your Journal. Deleting the sunset or your account removes
            the post too. Someone may have saved a picture of it while it was up, and we can&apos;t undo that.
          </p>
        </Section>
      )}

      <Section title="Cookies">
        <p>We use a few cookies. None are used for advertising or tracking across sites:</p>
        <List>
          <li>Your sign-in session.</li>
          <li>Whether you last viewed your Journal as cards or photos.</li>
          <li>For friends who react: who they are on this device, so they keep their name and reactions.</li>
          <li>For a day after tapping &ldquo;Start your own sunset Journal&rdquo; on a shared sunset, opening an invite from a friend, or tapping &ldquo;Start your own Journal&rdquo; on our homepage: that you came from one, and for a link sent to you by name, which one, so its sunsets can be added to your Journal.</li>
          <li>
            On our homepage: a random number, so we can count how many different people visit (and, if you sign up,
            that you came from the homepage); and for a day, the name of the campaign if you came from one of our links.
          </li>
        </List>
      </Section>

      <Section title="How long we keep it, and deleting it">
        <p>
          We keep your sunsets until you delete them. Deleting a sunset removes its photo, story and recordings, and what
          friends added to its story. Deleting
          your account (You → Delete my account) removes your account, every sunset, recording and share link at once.
        </p>
        <p>
          Nightly database backups are kept for 30 days, so deleted data can remain in a backup for up to 30 days before it
          is gone for good. Usage events aren&apos;t linked to your name or email and are kept to measure the service over
          time.
        </p>
      </Section>

      <Section title="Your choices and rights">
        <List>
          <li>
            <strong>Download</strong> everything (photos, recordings and a file of your stories) from{" "}
            <Link href="/account" className="underline">You</Link> → Download your sunsets.
          </li>
          <li>
            <strong>Correct</strong> your name and your sunsets at any time in the app.
          </li>
          <li>
            <strong>Delete</strong> a sunset, or your whole account, in the app.
          </li>
          <li>
            <strong>Ask us</strong> anything about your data, or to exercise any right your local law gives you, at{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="underline">{CONTACT_EMAIL}</a>. You can also complain to your data
            protection authority.
          </li>
        </List>
      </Section>

      <Section title="Security">
        <p>
          Connections are encrypted, photos and recordings are served only to you (or through a link you made), and the
          database isn&apos;t reachable from the internet. No service is perfectly secure; if something went wrong that
          affected you, we&apos;d tell you.
        </p>
      </Section>

      <Section title="Children">
        <p>
          Sunset Soul isn&apos;t for children under 13 (or the age your country requires to agree to this yourself). If you
          believe a child has made an account, tell us and we&apos;ll delete it.
        </p>
      </Section>

      <Section title="Changes">
        <p>If we change this policy in a way that matters, we&apos;ll tell you in the app or by email before it applies.</p>
      </Section>

      <Section title="Contact">
        <p>
          {OPERATOR}, <a href={`mailto:${CONTACT_EMAIL}`} className="underline">{CONTACT_EMAIL}</a>.
        </p>
      </Section>
    </LegalPage>
  );
}
