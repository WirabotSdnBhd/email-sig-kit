#!/usr/bin/env python3
"""Generate three contemporary signature options + a comparison gallery.

Writes into options/: each option-*.html is a self-contained, email-client-safe
signature ready to paste; gallery.html shows all three side by side in a
browser for choosing. Pick a winner, then promote it to email-signature.html.
"""
import os

LOGO = "https://raw.githubusercontent.com/AdamZikriZailani/wirabot-assets/main/wirabot-logo-small.png"
NAME = "Adam Zailani"
COMPANY = "Wirabot Sdn. Bhd."
EMAIL = "adamzailani@wirabot.com"
PHONE_D = "+60 18-310 9742"
PHONE_TEL = "+60183109742"
ADDR = ("Unit 705, Block A, Pusat Dagangan Phileo Damansara II, 15, Jalan 16/11, "
        "off Jalan Damansara, 46359 Petaling Jaya, Selangor")
TAGLINE = "ONE PARTNER, INFINITE ROBOTICS SOLUTIONS"
SITE = "https://wirabot.com"
INSTA = "https://www.instagram.com/wirabot_official/"

NAVY = "#0A1628"
BRAND = "#F04E23"
BRAND_BRIGHT = "#FF6B45"   # slightly lifted orange for dark background
MUTED = "#777777"
FAINT = "#9AA0A8"
FONT = "Arial, Helvetica, sans-serif"

# Shared contact line with an orange middot separator
def contacts(color, size=12):
    return (
        f'<a href="mailto:{EMAIL}" style="color:{color};text-decoration:none;">{EMAIL}</a>'
        f'<span style="color:{BRAND};font-weight:bold;">&nbsp;&nbsp;&middot;&nbsp;&nbsp;</span>'
        f'<a href="tel:{PHONE_TEL}" style="color:{color};text-decoration:none;">{PHONE_D}</a>'
    )

# ---------------------------------------------------------------- Option A
option_a = f"""<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;font-family:{FONT};">
  <tbody><tr>
    <td style="padding:0 26px 0 0;vertical-align:middle;">
      <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;">
        <tbody>
          <tr><td style="font-size:19px;font-weight:bold;color:{NAVY};padding:0 0 3px 0;white-space:nowrap;">{NAME}</td></tr>
          <tr><td style="font-size:12px;color:{MUTED};padding:0 0 11px 0;white-space:nowrap;">{COMPANY}</td></tr>
          <tr><td style="font-size:{13}px;color:#555555;padding:0 0 11px 0;white-space:nowrap;">{contacts('#555555', 13)}</td></tr>
          <tr><td style="font-size:11px;color:{FAINT};line-height:16px;width:330px;">{ADDR}</td></tr>
        </tbody>
      </table>
    </td>
    <td style="vertical-align:middle;">
      <img src="{LOGO}" width="54" height="54" alt="Wirabot" style="display:block;border:0;width:54px;height:54px;">
    </td>
  </tr></tbody>
</table>"""

# ---------------------------------------------------------------- Option B
option_b = f"""<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;font-family:{FONT};">
  <tbody>
    <tr>
      <td style="padding:0 0 12px 0;border-bottom:1px solid #E8E8E8;">
        <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;">
          <tbody><tr>
            <td style="padding:0 10px 0 0;vertical-align:middle;">
              <img src="{LOGO}" width="38" height="38" alt="Wirabot" style="display:block;border:0;width:38px;height:38px;">
            </td>
            <td style="vertical-align:middle;">
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;">
                <tbody>
                  <tr><td style="font-size:15px;font-weight:bold;letter-spacing:0.5px;color:{NAVY};white-space:nowrap;">WIRABOT</td></tr>
                  <tr><td style="font-size:8px;font-weight:600;letter-spacing:1.4px;color:#6C737E;padding:2px 0 0 0;white-space:nowrap;">{TAGLINE}</td></tr>
                </tbody>
              </table>
            </td>
          </tr></tbody>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:13px 0 0 0;">
        <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;">
          <tbody>
            <tr><td style="font-size:17px;font-weight:bold;color:{NAVY};white-space:nowrap;">{NAME}</td></tr>
            <tr><td style="font-size:11px;color:{MUTED};padding:1px 0 0 0;white-space:nowrap;">{COMPANY}</td></tr>
            <tr><td style="font-size:12px;color:#555555;padding:9px 0 13px 0;white-space:nowrap;">{contacts('#555555')}</td></tr>
            <tr>
              <td style="padding:0 0 13px 0;">
                <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;">
                  <tbody><tr>
                    <td bgcolor="{NAVY}" style="background-color:{NAVY};border-radius:14px;padding:6px 14px;">
                      <a href="{SITE}" style="color:#ffffff;font-size:11px;font-weight:bold;text-decoration:none;white-space:nowrap;">wirabot.com&nbsp;&nbsp;&#8599;</a>
                    </td>
                    <td style="width:8px;font-size:0;line-height:0;">&nbsp;</td>
                    <td style="border:1px solid {NAVY};border-radius:14px;padding:5px 13px;">
                      <a href="{INSTA}" style="color:{NAVY};font-size:11px;font-weight:bold;text-decoration:none;white-space:nowrap;">Instagram&nbsp;&nbsp;&#8599;</a>
                    </td>
                  </tr></tbody>
                </table>
              </td>
            </tr>
            <tr><td style="font-size:10px;color:{FAINT};line-height:15px;width:360px;">{ADDR}</td></tr>
          </tbody>
        </table>
      </td>
    </tr>
  </tbody>
</table>"""

# ---------------------------------------------------------------- Option C
option_c = f"""<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:separate;font-family:{FONT};">
  <tbody><tr>
    <td bgcolor="{NAVY}" style="background-color:{NAVY};border-radius:12px;padding:22px 26px;">
      <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;">
        <tbody>
          <tr>
            <td style="padding:0 12px 0 0;vertical-align:middle;">
              <img src="{LOGO}" width="42" height="42" alt="Wirabot" style="display:block;border:0;width:42px;height:42px;">
            </td>
            <td style="vertical-align:middle;">
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;">
                <tbody>
                  <tr><td style="font-size:16px;font-weight:bold;letter-spacing:0.5px;color:#ffffff;white-space:nowrap;">WIRABOT</td></tr>
                  <tr><td style="font-size:8px;font-weight:600;letter-spacing:1.4px;color:#98A2B3;padding:2px 0 0 0;white-space:nowrap;">{TAGLINE}</td></tr>
                </tbody>
              </table>
            </td>
          </tr>
          <tr>
            <td colspan="2" style="padding:16px 0 12px 0;">
              <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;">
                <tbody><tr><td width="34" height="3" bgcolor="{BRAND}" style="background-color:{BRAND};border-radius:2px;font-size:0;line-height:0;">&nbsp;</td></tr></tbody>
              </table>
            </td>
          </tr>
          <tr><td colspan="2" style="font-size:17px;font-weight:bold;color:#ffffff;padding:0 0 2px 0;white-space:nowrap;">{NAME}</td></tr>
          <tr><td colspan="2" style="font-size:11px;color:#C4CCDA;padding:0 0 10px 0;white-space:nowrap;">{COMPANY}</td></tr>
          <tr><td colspan="2" style="font-size:12px;color:#E8ECF3;padding:0 0 12px 0;white-space:nowrap;">{contacts('#E8ECF3').replace(BRAND, BRAND_BRIGHT)}</td></tr>
          <tr><td colspan="2" style="font-size:10px;color:#98A2B3;line-height:15px;width:340px;">{ADDR}</td></tr>
        </tbody>
      </table>
    </td>
  </tr></tbody>
</table>"""

# ---------------------------------------------------------------- Gallery
GALLERY = """<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Wirabot signature options</title>
<style>
  body { font-family: -apple-system, 'Segoe UI', Arial, sans-serif; background: #F4F5F7; margin: 0; padding: 42px 24px; }
  h1 { font-size: 22px; color: #0A1628; margin: 0 0 6px; }
  .sub { color: #7a8089; font-size: 14px; margin: 0 0 34px; max-width: 640px; line-height: 1.5; }
  .card { background: #fff; border-radius: 14px; padding: 30px 34px; margin: 0 0 26px; box-shadow: 0 1px 4px rgba(10,22,40,.08); max-width: 740px; }
  .label { font-size: 11px; font-weight: 700; letter-spacing: .12em; color: #F04E23; text-transform: uppercase; margin: 0 0 4px; }
  .desc { color: #8a8f98; font-size: 13px; margin: 0 0 20px; line-height: 1.5; }
  .sig { border: 1px dashed #e3e5ea; border-radius: 8px; padding: 26px; background: #fff; }
</style></head><body>
<h1>Wirabot email signature &mdash; pick a direction</h1>
<p class="sub">Three contemporary takes built from your website's design language (navy, brand orange,
uppercase tracked tagline). Each option file in this folder is paste-ready on its own.
Tell ZCode which one you want (or which elements to mix) and it becomes the official signature.</p>
<div class="card"><p class="label">Option A &mdash; The Minimalist</p>
<p class="desc">Typography does the work: oversized name, quiet grays, one orange accent, logo off to the right.
The most restrained and timeless; takes up the least space in a thread.</p>
<div class="sig">__OPTION_A__</div></div>
<div class="card"><p class="label">Option B &mdash; Brand Card</p>
<p class="desc">Lockup header, then you &mdash; with pill buttons linking wirabot.com and your Instagram.
Feels like a mini landing card in every email. (Buttons round in Gmail/Apple Mail; older
Outlook shows them square &mdash; still tidy.)</p>
<div class="sig">__OPTION_B__</div></div>
<div class="card"><p class="label">Option C &mdash; Navy Card</p>
<p class="desc">The boldest: a dark card mirroring your site header, white type, orange accent bar.
Maximum presence; desktop Outlook squares the corners, and dark blocks stand out more in long reply chains.</p>
<div class="sig">__OPTION_C__</div></div>
</body></html>"""

os.makedirs("options", exist_ok=True)
files = {
    "options/option-a-minimal.html": option_a,
    "options/option-b-brand.html": option_b,
    "options/option-c-navy.html": option_c,
}
for path, html in files.items():
    with open(path, "w", encoding="utf-8") as f:
        f.write(f'<!DOCTYPE html>\n<html><head><meta charset="utf-8"></head>'
                f'<body style="margin:24px;">\n{html}\n</body></html>')
    print("wrote", path)

gallery = (GALLERY.replace("__OPTION_A__", option_a)
                  .replace("__OPTION_B__", option_b)
                  .replace("__OPTION_C__", option_c))
with open("options/gallery.html", "w", encoding="utf-8") as f:
    f.write(gallery)
print("wrote options/gallery.html")
