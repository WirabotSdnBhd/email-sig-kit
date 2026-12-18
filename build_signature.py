#!/usr/bin/env python3
"""Build the Wirabot email signature.

The chosen design — "Minimalist" with pill buttons and an orange separator:
name and company on the left with the shield logo vertically centered on the
right, a brand-orange separator under the company line, then contact details,
the office address, and pill buttons linking wirabot.com and Instagram.

The logo is referenced from its public URL (hosted in the GitHub repo
AdamZikriZailani/wirabot-assets), so nothing is ever attached to outgoing
mail. Open email-signature.html in a browser, select all, copy, and paste it
into your email client's signature editor.

Edit the details below and re-run:  python3 build_signature.py
"""
from PIL import Image

SRC = "wirabot-logo.png"
OUT_PNG = "wirabot-logo-small.png"
OUT_HTML = "email-signature.html"

LOGO_URL = "https://raw.githubusercontent.com/AdamZikriZailani/wirabot-assets/main/wirabot-logo-small.png"

NAME = "Adam Zailani"
COMPANY = "Wirabot Sdn. Bhd."
EMAIL = "adamzailani@wirabot.com"
PHONE_DISPLAY = "+60 18-310 9742"
PHONE_TEL = "+60183109742"
ADDRESS = ("Unit 705, Block A, Pusat Dagangan Phileo Damansara II, 15, Jalan 16/11, "
           "off Jalan Damansara, 46359 Petaling Jaya, Selangor")
SITE = "https://wirabot.com"

NAVY = "#0A1628"           # name/pill color from the website
BRAND = "#F04E23"          # orange-red sampled from the logo
TEXT_MUTED = "#777777"
TEXT_FAINT = "#9AA0A8"
DISPLAY_H = 54             # logo height in CSS pixels

img = Image.open(SRC).convert("RGBA")
img = img.crop(img.getchannel("A").getbbox())  # trim transparent margins
retina_h = DISPLAY_H * 2
retina_w = round(img.width * retina_h / img.height)
img = img.resize((retina_w, retina_h), Image.LANCZOS)
img.save(OUT_PNG, optimize=True)

with open(OUT_PNG, "rb") as f:
    kb = len(f.read()) // 1024
disp_w = retina_w // 2

html = f"""<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Wirabot Email Signature</title>
</head>
<body style="margin:0; padding:0;">
<!-- Open this file in a browser, press Ctrl+A / Cmd+A, copy, then paste into
     your email client's signature editor. -->
<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="font-family: Arial, Helvetica, sans-serif; border-collapse: collapse;">
  <tbody>
    <tr>
      <td style="padding: 0 0 12px 0; border-bottom: 2px solid {BRAND};">
        <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse: collapse;">
          <tbody>
            <tr>
              <td valign="middle" style="vertical-align: middle; padding: 0 14px 0 0;">
                <img src="{LOGO_URL}" width="{disp_w}" height="{DISPLAY_H}" alt="Wirabot" style="display: block; border: 0; width: {disp_w}px; height: {DISPLAY_H}px;">
              </td>
              <td valign="middle" style="vertical-align: middle;">
                <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse: collapse;">
                  <tbody>
                    <tr>
                      <td style="font-size: 19px; font-weight: bold; color: {NAVY}; padding: 0; white-space: nowrap;">
                        {NAME}
                      </td>
                    </tr>
                    <tr>
                      <td style="font-size: 12px; color: {TEXT_MUTED}; padding: 3px 0 0 0; white-space: nowrap;">
                        {COMPANY}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </td>
    </tr>
    <tr>
      <td style="font-size: 13px; color: #555555; padding: 11px 0 0 0; white-space: nowrap;">
                <a href="mailto:{EMAIL}" style="color: #555555; text-decoration: none;">{EMAIL}</a>
                <span style="color: {BRAND}; font-weight: bold;">&nbsp;&nbsp;&middot;&nbsp;&nbsp;</span>
                <a href="tel:{PHONE_TEL}" style="color: #555555; text-decoration: none;">{PHONE_DISPLAY}</a>
              </td>
            </tr>
            <tr>
              <td style="font-size: 11px; color: {TEXT_FAINT}; line-height: 16px; width: 330px; padding: 0 0 14px 0;">
                {ADDRESS}
              </td>
            </tr>
            <tr>
              <td>
                <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse: collapse;">
                  <tbody>
                    <tr>
                      <td bgcolor="{NAVY}" style="background-color: {NAVY}; border-radius: 14px; padding: 6px 14px;">
                        <a href="{SITE}" style="color: #ffffff; font-size: 11px; font-weight: bold; text-decoration: none; white-space: nowrap;">wirabot.com&nbsp;&nbsp;&#8599;</a>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </td>
    </tr>
  </tbody>
</table>
</body>
</html>
"""

with open(OUT_HTML, "w", encoding="utf-8") as f:
    f.write(html)

print(f"wrote {OUT_HTML} (logo {kb} KB, hosted at {LOGO_URL})")
print("open it in a browser, select all, copy, paste into your email client's signature settings")
