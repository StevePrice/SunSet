import { copyrightLine } from "@/lib/copyright";
import { FooterLinks } from "@/components/footer-links";

/**
 * The small line at the bottom of every screen: copyright, then Home page · FAQ · Privacy · Terms
 * (PRD 6.13c, December 26, 2026), or just Privacy · Terms on Share Pages, which stay focused on the
 * sunset. The homepage and the FAQ have their own footer.
 */
export function CopyrightFooter() {
  return (
    <footer data-copyright-footer className="mt-auto flex flex-col items-center gap-1 px-4 pt-6 pb-4 text-center text-caption text-ink-muted">
      <FooterLinks />
      <small className="text-caption">{copyrightLine()}</small>
    </footer>
  );
}
