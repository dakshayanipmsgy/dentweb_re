# Solar solutions V7 — release review
The first development branch was merged into main, but the clean cPanel release does not deploy the landing page: live /solar-solutions/ and /solar-solutions/index.html returned HTTP 404 on 24 December 2026. Existing official logo and hero image returned HTTP 200. The previous .cpanel.yml invoked only the customer-portal whitelist. This revision adds a separate whitelist task (no changes to the customer-portal script) for the new directory and its logo assets. It refuses an unexpected checkout or symlink, creates a separate backup and verifies copied bytes; no deletion or full-root sync.
## Before release
Review the branch, confirm all logo permissions, merge to main, use cPanel Git Version Control > Manage > Pull or Deploy > Update from Remote > Deploy HEAD Commit for the clean release checkout. Verify https://dakshayani.co.in/solar-solutions/ and the JS/CSS and logo requests afterwards. No homepage modification is included. Do not send marketing until live smoke testing passes.
## Logo provenance and limits
- JREDA: https://api.jreda.com/all-uploaded-img/Header_img/65ddc1f826bad2024_02_27.jpeg (official site header).
- DWSD: http://dwsd.jharkhand.gov.in/Images/ddws-logo32.ico (official department's distinct 32 px favicon; no standalone higher-resolution departmental mark confirmed).
- JJM: https://jaljeevanmission.gov.in/themes/edutheme/images/jjm_new_logo.svg (converted to PNG for email compatibility).
- JBVNL: https://www.jbvnl.co.in/front/images/jbvnl_logo.png (scaled, unchanged artwork; Phase II is the programme caption, not a separate invented mark).
- PM Surya Ghar: https://cdnbbsr.s3waas.gov.in/s303412aef4dcdee4f934f7bf599f89783/uploads/2026/10/20261001680477294.pdf (exact logo crop, no certificate award or ministry emblem included).
- Selected client logo images APS, Bank of Baroda and Gramin Vikas Trust reused from prior V6 draft. Publication permission not independently established.
- Government of Jharkhand name only; its insignia contains the State Emblem of India, whose commercial use is restricted under sections 3–4 of the State Emblem of India (Prohibition of Improper Use) Act, 2005. Do not use it without appropriate authorization. Military canteens and ITI sites remain named only; no verified relevant mark or permission. All project references are stated by owner, not endorsements.
## Calculators
Model unchanged. Automated numerical tests from V6: node tests/solar-solutions.test.cjs. Live interactive browser test still pending. No subsidy assumed, 4.5 kWh/kWp/day planning default. All savings and financing indicative.
