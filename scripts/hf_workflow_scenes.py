"""HyperFrames scene generators for the Toplam facility workflow guide."""

from __future__ import annotations

from hf_common import scene_shell

FOREST = "#082D23"
DEEP = "#0B3328"
BG = "#0E1714"
CARD = "#15201B"
BORDER = "#2A3933"
INK = "#EDF4EF"
MUTED = "#91A49B"
MINT = "#72C79E"
CLAY = "#E2A070"
AMBER = "#E5B95C"
BLUE = "#8FA8C9"
RED = "#EF9084"


def facility_shell_css() -> str:
    return f"""
.app-stage {{
  position: absolute; inset: 0; background: {BG}; color: {INK}; overflow: hidden;
}}
.app-sidebar {{
  position: absolute; left: 0; top: 0; width: 290px; height: 1080px;
  background: {DEEP}; border-right: 1px solid #1E3A2F; padding: 34px 22px;
}}
.side-brand {{
  display: flex; align-items: center; gap: 15px; margin-bottom: 34px;
}}
.side-brand img {{ width: 52px; height: 52px; }}
.side-brand span {{
  font-family: 'Newsreader', serif; font-size: 44px; font-weight: 600; color: #FFFDF8;
}}
.side-facility {{
  background: #102E24; border: 1px solid #25483A; border-radius: 16px;
  padding: 17px 18px; margin-bottom: 30px;
}}
.side-facility strong {{ display: block; font-size: 23px; color: {INK}; line-height: 1.2; }}
.side-facility small {{ display: block; margin-top: 6px; font-size: 20px; color: #84A091; }}
.side-nav {{ display: flex; flex-direction: column; gap: 9px; }}
.side-item {{
  padding: 15px 18px; border-radius: 14px; color: #B7CAC0; font-size: 24px; font-weight: 700;
}}
.side-item.active {{
  background: rgba(255,255,255,.11); color: #FFFDF8; box-shadow: inset 4px 0 0 {MINT};
}}
.side-privacy {{
  position: absolute; left: 22px; bottom: 30px; width: 246px; padding: 18px;
  border: 1px solid #25483A; border-radius: 16px; background: rgba(255,255,255,.04);
}}
.side-privacy strong {{ display: block; font-size: 23px; color: {INK}; }}
.side-privacy small {{ display: block; margin-top: 7px; font-size: 20px; line-height: 1.35; color: #8FA99B; }}
.app-header {{
  position: absolute; left: 350px; top: 58px;
}}
.app-crumb {{ font-size: 21px; font-weight: 750; color: #7F968B; }}
.app-header h1 {{
  margin-top: 7px; font-family: 'Newsreader', serif; font-size: 58px; line-height: 1;
  font-weight: 400; color: {INK}; letter-spacing: -.025em;
}}
.app-sub {{ margin-top: 12px; font-size: 24px; color: {MUTED}; font-weight: 600; }}
.cursor-arrow {{
  position: absolute; z-index: 100; width: 46px; height: 58px; transform-origin: top left;
  filter: none;
}}
"""


def sidebar(active: str) -> str:
    items = [
        ("Overview", False),
        ("Patient records", False),
        ("New encounter", active == "record"),
        ("Bulk & OCR import", active == "import"),
        ("Sync Centre", active == "sync"),
    ]
    nav = "".join(
        f'<div class="side-item{" active" if is_active else ""}">{label}</div>'
        for label, is_active in items
    )
    return f"""
<aside class="app-sidebar">
  <div class="side-brand">
    <img src="assets/logo-mark.svg" alt="">
    <span>toplam</span>
  </div>
  <div class="side-facility">
    <strong>Lagos University Teaching Hospital</strong>
    <small>LUTH-LAG · Lagos</small>
  </div>
  <nav class="side-nav">{nav}</nav>
  <div class="side-privacy">
    <strong>Two-plane privacy</strong>
    <small>Patient records stay here; government sees aggregate cells only.</small>
  </div>
</aside>
"""


def cursor_svg_class(cls: str) -> str:
    return (
        f'<svg class="{cls} cursor-arrow" viewBox="0 0 46 58" aria-hidden="true">'
        '<path d="M4 3 L4 43 L15 33 L23 52 L32 48 L24 30 L39 29 Z" '
        'fill="#FFFDF8" stroke="#102D22" stroke-width="3" stroke-linejoin="round"/>'
        "</svg>"
    )


def workflow_w1(duration: float) -> str:
    css = f"""
.w1-stage {{
  position: absolute; inset: 0; background: {BG}; overflow: hidden;
}}
.w1-view {{
  position: absolute; inset: 0; transform-origin: 1520px 182px;
}}
.w1-shot {{
  position: absolute; left: 0; top: 0; width: 1920px; height: 1080px;
  object-fit: cover;
}}
.w1-highlight {{
  position: absolute; left: 1441px; top: 158px; width: 158px; height: 48px;
  border: 3px solid {MINT}; border-radius: 14px; opacity: 0;
  box-shadow: 0 0 0 7px rgba(114,199,158,.13); transform-origin: center center;
}}
.w1-cursor {{
  left: 1740px; top: 900px;
}}
.cursor-arrow {{
  position: absolute; z-index: 100; width: 46px; height: 58px; transform-origin: top left;
}}
"""
    markup = f"""
<div class="w1-stage">
  <div class="w1-view" data-layout-allow-overflow>
    <img class="w1-shot" src="assets/captures/facility-overview-dark-1920.png" alt="">
    <div class="w1-highlight"></div>
    {cursor_svg_class("w1-cursor")}
  </div>
</div>
"""
    js = """
tl.fromTo(".w1-view", { scale: 1.035 }, { scale: 1, duration: span(.16), ease: "power2.out" }, at(.01));
tl.fromTo(".w1-highlight", { opacity: 0, scale: .9 }, { opacity: 1, scale: 1, duration: span(.08), ease: "power4.out" }, at(.12));
tl.fromTo(".w1-cursor", { opacity: 0, x: 0, y: 0 }, { opacity: 1, x: -220, y: -718, duration: span(.25), ease: "power2.inOut" }, at(.06));
tl.to(".w1-cursor", { scale: .82, duration: span(.025), ease: "power2.in" }, at(.35));
tl.to(".w1-cursor", { scale: 1, duration: span(.045), ease: "power2.out" }, at(.38));
tl.to(".w1-highlight", { scale: .95, duration: span(.025), ease: "power2.in" }, at(.35));
tl.to(".w1-highlight", { scale: 1, duration: span(.06), ease: "power2.out" }, at(.38));
tl.to(".w1-view", { scale: 1.78, x: -560, y: 358, duration: span(.15), ease: "power2.inOut" }, at(.52));
"""
    return scene_shell("workflow-w1", duration, css, markup, js)


def workflow_w2(duration: float) -> str:
    css = f"""
{facility_shell_css()}
.w2-app {{ position: absolute; inset: 0; transform-origin: center center; }}
.w2-card {{
  position: absolute; top: 215px; height: 780px; background: {CARD};
  border: 1px solid {BORDER}; border-radius: 26px; padding: 34px 36px;
  box-shadow: 0 20px 48px rgba(0,0,0,.16);
}}
.w2-residence {{ left: 350px; width: 680px; }}
.w2-diagnosis {{ left: 1060px; width: 780px; }}
.w2-card h2 {{
  font-size: 34px; line-height: 1.1; font-weight: 800; color: {INK};
}}
.w2-card-sub {{ margin-top: 8px; font-size: 23px; line-height: 1.3; color: {MUTED}; font-weight: 600; }}
.w2-field {{
  position: absolute; left: 36px; width: 608px;
}}
.w2-field.dx {{ width: 708px; }}
.w2-label {{
  font-size: 25px; color: #C4D5CD; font-weight: 750; margin-bottom: 9px;
}}
.w2-input {{
  position: relative; height: 80px; padding: 0 24px; border: 2px solid #394B44;
  border-radius: 16px; background: #0F1A16; display: flex; align-items: center;
  font-size: 30px; font-weight: 700; color: {INK}; overflow: hidden;
}}
.w2-input .placeholder {{ color: #7F9289; font-weight: 550; }}
.w2-state {{ top: 130px; }}
.w2-lga {{ top: 278px; }}
.w2-date {{ top: 426px; }}
.w2-outcome {{ top: 574px; }}
.w2-dx-field {{ top: 128px; }}
.w2-menu {{
  position: absolute; left: 36px; width: 608px; padding: 8px; border-radius: 16px;
  background: #101915; border: 2px solid #3B4C45; box-shadow: 0 20px 42px rgba(0,0,0,.34);
  opacity: 0; z-index: 12;
}}
.w2-state-menu {{ top: 242px; height: 166px; }}
.w2-lga-menu {{ top: 390px; height: 166px; }}
.w2-dx-menu {{ left: 36px; top: 238px; width: 708px; height: 234px; }}
.w2-option {{
  height: 74px; display: flex; align-items: center; justify-content: space-between;
  padding: 0 18px; border-radius: 11px; font-size: 28px; font-weight: 700; color: {INK};
}}
.w2-dx-option {{
  height: 70px; display: flex; align-items: center; gap: 14px; padding: 0 16px;
  border-radius: 11px; font-size: 27px; font-weight: 700; color: {INK};
}}
.w2-option.active, .w2-dx-option.active {{ background: rgba(114,199,158,.14); color: {MINT}; }}
.w2-code {{
  display: inline-flex; padding: 6px 10px; border-radius: 9px; background: #1B392D;
  color: {MINT}; font-size: 23px; font-weight: 800;
}}
.w2-dx-input {{
  position: absolute; left: 36px; top: 128px; width: 708px;
}}
.w2-type-chars {{ display: flex; align-items: center; }}
.w2-type-chars span {{ opacity: 0; }}
.w2-mapping {{
  position: absolute; left: 36px; top: 506px; width: 708px; padding: 24px;
  border-radius: 18px; background: #10271F; border: 2px solid #2D5142; opacity: 0;
}}
.w2-mapping-row {{ display: flex; align-items: center; gap: 14px; font-size: 31px; font-weight: 800; }}
.w2-mapping-row .mint {{ color: {MINT}; }}
.w2-mapping-row .arrow {{ color: {CLAY}; }}
.w2-mapping-sub {{ margin-top: 10px; font-size: 25px; color: #B7CAC0; font-weight: 600; }}
.w2-examples {{
  position: absolute; left: 36px; top: 648px; width: 708px; opacity: 0;
}}
.w2-example-row {{
  display: flex; justify-content: space-between; gap: 12px; font-size: 26px;
  color: #D4E2DB; font-weight: 650; padding: 7px 0;
}}
.w2-example-row strong {{ color: {MINT}; }}
.w2-audit {{
  position: absolute; left: 36px; top: 744px; width: 708px; padding: 14px 18px;
  border: 1px solid #2A3933; border-radius: 12px; background: #101915;
  color: #9FB5AA; font-size: 23px; font-weight: 650; opacity: 0;
}}
.w2-cursor {{ left: 1470px; top: 950px; }}
"""
    markup = f"""
<div class="app-stage">
  <div class="w2-app">
    {sidebar("record")}
    <div class="app-header">
      <div class="app-crumb">FACILITY PORTAL &nbsp;›&nbsp; LUTH-LAG</div>
      <h1>New encounter</h1>
      <div class="app-sub">Searchable locations and ICD-11 normalisation</div>
    </div>

    <section class="w2-card w2-residence">
      <h2>Residence &amp; encounter</h2>
      <div class="w2-card-sub">Searchable Nigerian states and LGAs</div>

      <div class="w2-field w2-state">
        <div class="w2-label">State</div>
        <div class="w2-input">
          <span class="w2-state-placeholder placeholder">Type a state or FCT…</span>
          <span class="w2-state-value" style="opacity:0;">Lagos</span>
        </div>
      </div>
      <div class="w2-menu w2-state-menu" data-layout-allow-overlap data-layout-allow-occlusion>
        <div class="w2-option active"><span>Lagos</span><span class="w2-code">LAG</span></div>
        <div class="w2-option"><span>Kano</span><span class="w2-code">KAN</span></div>
        <div class="w2-option"><span>Oyo</span><span class="w2-code">OYO</span></div>
      </div>

      <div class="w2-field w2-lga">
        <div class="w2-label">Local government area</div>
        <div class="w2-input">
          <span class="w2-lga-placeholder placeholder">Search LGAs…</span>
          <span class="w2-lga-value" style="opacity:0;">Mushin</span>
        </div>
      </div>
      <div class="w2-menu w2-lga-menu" data-layout-allow-overlap data-layout-allow-occlusion>
        <div class="w2-option active"><span>Mushin</span><span class="w2-code">MUS</span></div>
        <div class="w2-option"><span>Ikeja</span><span class="w2-code">IKJ</span></div>
        <div class="w2-option"><span>Surulere</span><span class="w2-code">LSR</span></div>
      </div>

      <div class="w2-field w2-date">
        <div class="w2-label">Encounter date</div>
        <div class="w2-input">2026-12-18</div>
      </div>
      <div class="w2-field w2-outcome">
        <div class="w2-label">Outcome</div>
        <div class="w2-input">Treated</div>
      </div>
    </section>

    <section class="w2-card w2-diagnosis">
      <h2>Diagnosis &amp; ICD-11 normalisation</h2>
      <div class="w2-card-sub">Type familiar clinical wording. Choose the reviewed match.</div>

      <div class="w2-dx-input">
        <div class="w2-label">Primary diagnosis</div>
        <div class="w2-input">
          <span class="w2-dx-placeholder placeholder">Search malaria, high BP, TB, ICD-11 code…</span>
          <span class="w2-type-chars">
            <span>H</span><span>i</span><span>g</span><span>h</span><span>&nbsp;</span><span>B</span><span>P</span>
          </span>
        </div>
      </div>
      <div class="w2-menu w2-dx-menu" data-layout-allow-overlap data-layout-allow-occlusion>
        <div class="w2-dx-option active"><span class="w2-code">BA00</span><span>Essential hypertension</span></div>
        <div class="w2-dx-option"><span class="w2-code">1F40</span><span>Malaria due to P. falciparum</span></div>
        <div class="w2-dx-option"><span class="w2-code">5A11</span><span>Type 2 diabetes mellitus</span></div>
      </div>

      <div class="w2-mapping">
        <div class="w2-mapping-row"><span>“High BP”</span><span class="arrow">→</span><span class="mint">BA00</span></div>
        <div class="w2-mapping-sub">Essential hypertension · normalised to ICD-11</div>
      </div>

      <div class="w2-examples">
        <div class="w2-example-row"><span>Malaria fever</span><strong>1F40</strong></div>
        <div class="w2-example-row"><span>Pulmonary TB</span><strong>1B10</strong></div>
      </div>

      <div class="w2-audit">Original wording “High BP” kept for audit · aggregate keyed by BA00</div>
    </section>
    {cursor_svg_class("w2-cursor")}
  </div>
</div>
"""
    js = """
tl.fromTo(".w2-app", { scale: 1.035 }, { scale: 1, duration: span(.10), ease: "power2.out" }, at(.01));
tl.fromTo(".w2-state-menu", { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: span(.05), ease: "power3.out" }, at(.02));
tl.fromTo(".w2-cursor", { opacity: 0, x: -280, y: -180 }, { opacity: 1, x: -900, y: -445, duration: span(.10), ease: "power2.inOut" }, at(.02));
tl.to(".w2-cursor", { scale: .82, duration: span(.018), ease: "power2.in" }, at(.105));
tl.to(".w2-cursor", { scale: 1, duration: span(.032), ease: "power2.out" }, at(.123));
tl.to(".w2-state-menu", { opacity: 0, y: -10, duration: span(.04), ease: "power3.in" }, at(.13));
tl.to(".w2-state-placeholder", { opacity: 0, duration: span(.025), ease: "power2.out" }, at(.13));
tl.fromTo(".w2-state-value", { opacity: 0 }, { opacity: 1, duration: span(.04), ease: "power2.out" }, at(.14));

tl.fromTo(".w2-lga-menu", { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: span(.05), ease: "power3.out" }, at(.165));
tl.to(".w2-cursor", { x: -900, y: -300, duration: span(.10), ease: "power2.inOut" }, at(.165));
tl.to(".w2-cursor", { scale: .82, duration: span(.018), ease: "power2.in" }, at(.245));
tl.to(".w2-cursor", { scale: 1, duration: span(.032), ease: "power2.out" }, at(.263));
tl.to(".w2-lga-menu", { opacity: 0, y: -10, duration: span(.04), ease: "power3.in" }, at(.27));
tl.to(".w2-lga-placeholder", { opacity: 0, duration: span(.025), ease: "power2.out" }, at(.27));
tl.fromTo(".w2-lga-value", { opacity: 0 }, { opacity: 1, duration: span(.04), ease: "power2.out" }, at(.28));

tl.to(".w2-dx-placeholder", { opacity: 0, duration: span(.02), ease: "power2.out" }, at(.31));
tl.to(".w2-type-chars span", { opacity: 1, duration: span(.003), stagger: span(.014), ease: "none" }, at(.315));
tl.fromTo(".w2-dx-menu", { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: span(.05), ease: "power3.out" }, at(.35));
tl.to(".w2-cursor", { x: -140, y: -484, duration: span(.10), ease: "power2.inOut" }, at(.35));
tl.to(".w2-cursor", { scale: .82, duration: span(.018), ease: "power2.in" }, at(.435));
tl.to(".w2-cursor", { scale: 1, duration: span(.032), ease: "power2.out" }, at(.453));
tl.to(".w2-dx-menu", { opacity: 0, y: -10, duration: span(.04), ease: "power3.in" }, at(.46));
tl.fromTo(".w2-mapping", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: span(.07), ease: "power4.out" }, at(.48));
tl.fromTo(".w2-examples", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: span(.07), ease: "power4.out" }, at(.60));
tl.fromTo(".w2-audit", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: span(.07), ease: "power4.out" }, at(.77));
"""
    return scene_shell("workflow-w2", duration, css, markup, js)


def workflow_w3(duration: float) -> str:
    css = f"""
{facility_shell_css()}
.w3-app {{ position: absolute; inset: 0; transform-origin: center center; }}
.w3-card {{
  position: absolute; left: 350px; top: 205px; width: 1460px; height: 810px;
  background: {CARD}; border: 1px solid {BORDER}; border-radius: 26px; padding: 34px 40px;
  box-shadow: 0 20px 48px rgba(0,0,0,.16);
}}
.w3-head {{
  display: flex; align-items: flex-start; gap: 20px;
}}
.w3-icon {{
  width: 54px; height: 54px; border-radius: 14px; background: #3A221E;
  color: #F0A5A0; display: flex; align-items: center; justify-content: center;
  font-size: 34px; font-weight: 800; flex: 0 0 54px;
}}
.w3-head h2 {{ font-size: 35px; font-weight: 800; color: {INK}; line-height: 1.15; }}
.w3-head p {{ margin-top: 7px; font-size: 24px; line-height: 1.35; color: {MUTED}; font-weight: 600; }}
.w3-consent {{
  position: absolute; left: 40px; top: 128px; width: 1380px; height: 112px;
  padding: 22px 24px; display: flex; align-items: center; gap: 20px;
  background: #12271F; border: 2px solid #2D5142; border-radius: 17px;
}}
.w3-checkbox {{
  width: 44px; height: 44px; border-radius: 9px; border: 3px solid #3D5F50;
  background: #0F1A16; display: flex; align-items: center; justify-content: center;
  flex: 0 0 44px;
}}
.w3-checkbox svg {{ width: 28px; height: 28px; opacity: 0; }}
.w3-consent strong {{ display: block; font-size: 28px; color: {INK}; font-weight: 800; }}
.w3-consent small {{ display: block; margin-top: 6px; font-size: 22px; color: #9FB5AA; font-weight: 600; }}
.w3-fields {{
  position: absolute; left: 40px; top: 258px; width: 1380px;
  display: grid; grid-template-columns: 1fr 1fr; gap: 18px 30px;
}}
.w3-field {{
  min-height: 135px; opacity: 0;
}}
.w3-field-label {{ font-size: 25px; color: #C4D5CD; font-weight: 750; margin-bottom: 8px; }}
.w3-select {{
  height: 76px; padding: 0 22px; background: #0F1A16; border: 2px solid #394B44;
  border-radius: 15px; display: flex; align-items: center; justify-content: space-between;
  font-size: 28px; font-weight: 700; color: #82968D;
}}
.w3-select.has-value {{ color: {INK}; }}
.w3-value {{ opacity: 0; }}
.w3-arrow {{ color: #879B92; font-size: 26px; }}
.w3-sensitive {{
  display: inline-flex; margin-top: 7px; padding: 4px 8px; border-radius: 7px;
  background: rgba(226,160,112,.12); color: {CLAY}; font-size: 20px; font-weight: 800;
}}
.w3-foot {{
  position: absolute; left: 40px; bottom: 20px; width: 1380px; padding: 13px 18px;
  border: 1px solid #2A3933; border-radius: 12px; background: #101915;
  color: #9FB5AA; font-size: 23px; font-weight: 650; opacity: 0;
}}
.w3-cursor {{ left: 1460px; top: 930px; }}
.w3-veil {{
  position: absolute; inset: 0; background: {MINT}; transform-origin: center bottom;
  opacity: 0; z-index: 120;
}}
"""
    markup = f"""
<div class="app-stage">
  <div class="w3-app">
    {sidebar("record")}
    <div class="app-header">
      <div class="app-crumb">FACILITY PORTAL &nbsp;›&nbsp; LUTH-LAG</div>
      <h1>New encounter</h1>
      <div class="app-sub">Consent-based patient context</div>
    </div>

    <section class="w3-card">
      <div class="w3-head">
        <div class="w3-icon">+</div>
        <div>
          <h2>Patient context &amp; social determinants</h2>
          <p>Optional answers help the nation observe patterns without exposing individuals or places.</p>
        </div>
      </div>
      <div class="w3-consent">
        <div class="w3-checkbox">
          <svg viewBox="0 0 28 28" aria-hidden="true"><path d="M4 14 L11 21 L24 7" fill="none" stroke="#082D23" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </div>
        <div>
          <strong>Patient consents to de-identified context aggregation</strong>
          <small>National by quarter · k ≥ 10 · no name, facility, state, LGA or exact date in the national aggregate</small>
        </div>
      </div>

      <div class="w3-fields">
        <div class="w3-field">
          <div class="w3-field-label">Tobacco use</div>
          <div class="w3-select"><span>Not recorded</span><span class="w3-arrow">⌄</span></div>
        </div>
        <div class="w3-field">
          <div class="w3-field-label">Alcohol use</div>
          <div class="w3-select"><span>Not recorded</span><span class="w3-arrow">⌄</span></div>
        </div>
        <div class="w3-field w3-exercise-field">
          <div class="w3-field-label">Last exercise or sport</div>
          <div class="w3-select"><span class="w3-exercise-old">Not recorded</span><span class="w3-exercise-new w3-value">Within the last week</span><span class="w3-arrow">⌄</span></div>
        </div>
        <div class="w3-field w3-sleep-field">
          <div class="w3-field-label">Usual sleep</div>
          <div class="w3-select"><span class="w3-sleep-old">Not recorded</span><span class="w3-sleep-new w3-value">7–8 hours</span><span class="w3-arrow">⌄</span></div>
        </div>
        <div class="w3-field">
          <div class="w3-field-label">Last sexual intercourse</div>
          <div class="w3-select has-value"><span>Prefer not to say</span><span class="w3-arrow">⌄</span></div>
          <div class="w3-sensitive">Adult only · national aggregate</div>
        </div>
        <div class="w3-field">
          <div class="w3-field-label">New sexual partner</div>
          <div class="w3-select has-value"><span>Prefer not to say</span><span class="w3-arrow">⌄</span></div>
          <div class="w3-sensitive">Adult only · national aggregate</div>
        </div>
      </div>
      <div class="w3-foot">No free-text notes. Sensitive questions are hidden for patients under 18.</div>
    </section>
    {cursor_svg_class("w3-cursor")}
  </div>
  <div class="w3-veil" data-layout-allow-overflow></div>
</div>
"""
    js = """
tl.fromTo(".w3-app", { scale: 1.025 }, { scale: 1, duration: span(.09), ease: "power2.out" }, at(.01));
tl.fromTo(".w3-cursor", { opacity: 0, x: 0, y: 0 }, { opacity: 1, x: -1020, y: -565, duration: span(.09), ease: "power2.inOut" }, at(.025));
tl.to(".w3-cursor", { scale: .82, duration: span(.018), ease: "power2.in" }, at(.10));
tl.to(".w3-cursor", { scale: 1, duration: span(.032), ease: "power2.out" }, at(.118));
tl.to(".w3-checkbox", { backgroundColor: "#72C79E", borderColor: "#72C79E", duration: span(.045), ease: "power2.out" }, at(.118));
tl.to(".w3-checkbox svg", { opacity: 1, duration: span(.04), ease: "power2.out" }, at(.135));
tl.fromTo(".w3-field", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: span(.08), stagger: span(.025), ease: "power4.out" }, at(.17));

tl.to(".w3-cursor", { x: -755, y: -273, duration: span(.09), ease: "power2.inOut" }, at(.295));
tl.to(".w3-cursor", { scale: .82, duration: span(.018), ease: "power2.in" }, at(.37));
tl.to(".w3-cursor", { scale: 1, duration: span(.032), ease: "power2.out" }, at(.388));
tl.to(".w3-exercise-old", { opacity: 0, duration: span(.03), ease: "power2.out" }, at(.39));
tl.to(".w3-exercise-new", { opacity: 1, duration: span(.045), ease: "power2.out" }, at(.40));

tl.to(".w3-cursor", { x: -45, y: -273, duration: span(.09), ease: "power2.inOut" }, at(.49));
tl.to(".w3-cursor", { scale: .82, duration: span(.018), ease: "power2.in" }, at(.56));
tl.to(".w3-cursor", { scale: 1, duration: span(.032), ease: "power2.out" }, at(.578));
tl.to(".w3-sleep-old", { opacity: 0, duration: span(.03), ease: "power2.out" }, at(.58));
tl.to(".w3-sleep-new", { opacity: 1, duration: span(.045), ease: "power2.out" }, at(.59));
tl.fromTo(".w3-foot", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: span(.08), ease: "power4.out" }, at(.60));

tl.set(".w3-veil", { opacity: 1 }, at(.935));
tl.fromTo(".w3-veil", { scaleY: 0 }, { scaleY: 1, duration: span(.065), ease: "power3.inOut" }, at(.935));
"""
    return scene_shell("workflow-w3", duration, css, markup, js)


def workflow_w4(duration: float) -> str:
    css = f"""
.w4-stage {{
  position: absolute; inset: 0; background: {FOREST}; color: {INK}; overflow: hidden;
}}
.w4-veil {{
  position: absolute; inset: 0; background: {MINT}; z-index: 100; transform-origin: center bottom;
}}
.w4-kicker {{
  position: absolute; left: 120px; top: 68px; font-size: 24px; font-weight: 800;
  letter-spacing: .11em; color: {MINT}; text-transform: uppercase;
}}
.w4-title {{
  position: absolute; left: 120px; top: 104px; font-family: 'Newsreader', serif;
  font-size: 72px; font-weight: 400; line-height: 1; color: #FFFDF8;
}}
.w4-minor {{
  position: absolute; left: 120px; top: 245px; width: 500px; height: 600px;
  padding: 32px; border-radius: 26px; background: #103A2D; border: 2px solid #2B5747;
}}
.w4-tag {{
  display: inline-flex; padding: 7px 13px; border-radius: 999px; background: rgba(226,160,112,.14);
  color: {CLAY}; font-size: 28px; font-weight: 800; letter-spacing: .05em; text-transform: uppercase;
}}
.w4-minor h2 {{ margin-top: 22px; font-family: 'Newsreader', serif; font-size: 62px; font-weight: 600; color: #FFFDF8; }}
.w4-minor p {{ margin-top: 8px; font-size: 26px; color: #A9BDB4; font-weight: 650; }}
.w4-hidden-row {{
  display: flex; justify-content: space-between; align-items: center; gap: 16px;
  margin-top: 26px; padding: 20px 18px; border-radius: 14px; background: #0C2E24;
  border: 1px solid #284B3D; font-size: 26px; font-weight: 700; color: #91A79D;
}}
.w4-hidden-row strong {{ color: {CLAY}; font-size: 22px; }}
.w4-note {{ margin-top: 26px; font-size: 25px; line-height: 1.35; color: #B7CAC0; font-weight: 600; }}
.w4-gate {{
  position: absolute; left: 720px; top: 225px; width: 370px; height: 660px;
  padding: 32px 28px; border-radius: 28px; background: #0D382B; border: 3px solid {MINT};
  text-align: center;
}}
.w4-gate small {{ display: block; font-size: 23px; font-weight: 800; letter-spacing: .09em; color: {MINT}; text-transform: uppercase; }}
.w4-gate-big {{
  margin-top: 20px; font-family: 'Newsreader', serif; font-size: 92px; line-height: .9;
  color: {MINT}; font-weight: 600;
}}
.w4-gate-label {{ margin-top: 10px; font-size: 25px; font-weight: 750; color: #CBE0D6; }}
.w4-geo-list {{ margin-top: 30px; display: flex; flex-direction: column; gap: 14px; }}
.w4-geo {{
  position: relative; display: flex; justify-content: center; padding: 10px 12px;
  border-radius: 10px; background: #0A2C21; font-size: 25px; font-weight: 700; color: #C4D5CD;
}}
.w4-strike {{
  position: absolute; left: 22%; top: 50%; width: 56%; height: 3px; background: {CLAY};
  transform-origin: left center;
}}
.w4-never {{ margin-top: 26px; font-size: 23px; line-height: 1.35; color: #9FB5AA; font-weight: 650; }}
.w4-signals {{
  position: absolute; left: 1200px; top: 245px; width: 600px; height: 600px;
}}
.w4-signal {{
  margin-bottom: 22px; padding: 26px 28px; border-radius: 22px; background: #103A2D;
  border: 2px solid #2B5747; opacity: 0;
}}
.w4-signal strong {{ display: block; font-size: 29px; color: #FFFDF8; line-height: 1.2; }}
.w4-signal small {{ display: block; margin-top: 9px; font-size: 24px; color: #A9BDB4; font-weight: 600; }}
.w4-delta {{ margin-top: 16px; font-size: 40px; font-weight: 800; }}
.w4-delta.up {{ color: {CLAY}; }}
.w4-delta.down {{ color: {BLUE}; }}
.w4-foot {{
  position: absolute; left: 120px; top: 900px; width: 1680px; padding: 23px 28px;
  border-radius: 18px; background: #103A2D; border: 2px solid #2B5747;
  text-align: center; font-size: 27px; font-weight: 750; color: #CBE0D6; opacity: 0;
}}
.w4-flood {{
  position: absolute; right: 0; bottom: 0; width: 300px; height: 120px;
  background: {BG}; opacity: 0; transform-origin: right bottom; z-index: 110;
}}
"""
    markup = f"""
<div class="w4-stage">
  <div class="w4-kicker">Privacy by architecture</div>
  <div class="w4-title">Consent becomes a boundary.</div>

  <div class="w4-minor">
    <div class="w4-tag">Under 18</div>
    <h2>15 yrs</h2>
    <p>Sexual-health context stays hidden.</p>
    <div class="w4-hidden-row"><span>Last sexual intercourse</span><strong>Hidden</strong></div>
    <div class="w4-hidden-row"><span>New sexual partner</span><strong>Hidden</strong></div>
    <div class="w4-note">Habits, exercise and sleep remain available only with consent.</div>
  </div>

  <div class="w4-gate">
    <small>National aggregate</small>
    <div class="w4-gate-big">k ≥ 10</div>
    <div class="w4-gate-label">Quarterly · sensitive context</div>
    <div class="w4-geo-list">
      <div class="w4-geo"><span>No state</span><i class="w4-strike" data-layout-ignore></i></div>
      <div class="w4-geo"><span>No LGA</span><i class="w4-strike" data-layout-ignore></i></div>
      <div class="w4-geo"><span>No facility</span><i class="w4-strike" data-layout-ignore></i></div>
    </div>
    <div class="w4-never">Sensitive answers are never geotagged.</div>
  </div>

  <div class="w4-signals">
    <div class="w4-signal">
      <strong>HIV disease × New sexual partner: Yes</strong>
      <small>Observed co-occurrence · 40 cases</small>
      <div class="w4-delta up">+24.1 pp vs national</div>
    </div>
    <div class="w4-signal">
      <strong>Depression × 7–8 hours sleep</strong>
      <small>Observed co-occurrence · 55 cases</small>
      <div class="w4-delta down">−25.3 pp vs national</div>
    </div>
  </div>

  <div class="w4-foot">Observed · not causal · national k≥10</div>
  <div class="w4-veil" data-layout-allow-overflow></div>
  <div class="w4-flood" data-layout-allow-overflow></div>
</div>
"""
    js = """
tl.to(".w4-veil", { y: -1080, duration: span(.055), ease: "power3.inOut" }, at(0));
tl.fromTo(".w4-minor", { opacity: 0, x: -35 }, { opacity: 1, x: 0, duration: span(.12), ease: "power4.out" }, at(.10));
tl.fromTo(".w4-hidden-row", { opacity: .4 }, { opacity: 1, duration: span(.09), stagger: span(.04), ease: "power2.out" }, at(.18));
tl.fromTo(".w4-gate", { opacity: 0, scale: .92 }, { opacity: 1, scale: 1, duration: span(.14), ease: "power4.out" }, at(.31));
tl.fromTo(".w4-gate-big", { scale: .72 }, { scale: 1, duration: span(.12), ease: "power4.out" }, at(.39));
tl.fromTo(".w4-strike", { scaleX: 0 }, { scaleX: 1, duration: span(.08), stagger: span(.045), ease: "power3.out" }, at(.46));
tl.fromTo(".w4-signal", { opacity: 0, x: 32 }, { opacity: 1, x: 0, duration: span(.10), stagger: span(.08), ease: "power4.out" }, at(.61));
tl.fromTo(".w4-foot", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: span(.08), ease: "power4.out" }, at(.72));
tl.set(".w4-flood", { opacity: 1 }, at(.93));
tl.fromTo(".w4-flood", { scale: .7 }, { scale: 12, duration: span(.10), ease: "power3.in" }, at(.93));
"""
    return scene_shell("workflow-w4", duration, css, markup, js)


def workflow_w5(duration: float) -> str:
    css = f"""
{facility_shell_css()}
.w5-app {{ position: absolute; inset: 0; }}
.w5-conn {{
  position: absolute; right: 78px; top: 74px; display: inline-flex; align-items: center;
  gap: 10px; padding: 12px 18px; border-radius: 999px; font-size: 24px; font-weight: 800;
}}
.w5-conn.off {{ background: rgba(229,185,92,.15); color: {AMBER}; border: 1px solid #5A4828; }}
.w5-conn.on {{ background: rgba(114,199,158,.14); color: {MINT}; border: 1px solid #2F5946; }}
.w5-conn-dot {{ width: 12px; height: 12px; border-radius: 50%; background: currentColor; }}
.w5-panel {{
  position: absolute; left: 350px; top: 205px; width: 1460px; height: 760px;
  background: {CARD}; border: 1px solid {BORDER}; border-radius: 26px; padding: 38px 42px;
}}
.w5-panel h2 {{ font-size: 36px; font-weight: 800; color: {INK}; }}
.w5-panel-sub {{ margin-top: 8px; font-size: 24px; color: {MUTED}; font-weight: 600; }}
.w5-status-row {{
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-top: 30px;
}}
.w5-stat {{
  padding: 22px 24px; border-radius: 17px; background: #101A16; border: 1px solid {BORDER};
}}
.w5-stat span {{ display: block; font-size: 21px; font-weight: 800; color: #82978D; letter-spacing: .05em; text-transform: uppercase; }}
.w5-stat strong {{ display: block; margin-top: 8px; font-size: 34px; font-weight: 800; color: {INK}; }}
.w5-stat small {{ display: block; margin-top: 6px; font-size: 21px; color: #8FA49A; font-weight: 600; }}
.w5-stat.connection-off strong {{ color: {AMBER}; }}
.w5-stat.connection-on strong {{ color: {MINT}; }}
.w5-count-zero, .w5-count-one {{
  position: absolute;
}}
.w5-count-wrap {{ position: relative; height: 44px; }}
.w5-count-zero {{ opacity: 1; }}
.w5-count-one {{ opacity: 0; }}
.w5-queue {{
  margin-top: 28px; padding: 26px 28px; border-radius: 20px; background: #172821;
  border: 1px solid #2A3933; display: grid; grid-template-columns: 1fr auto;
  gap: 24px; align-items: center; opacity: 0;
}}
.w5-queue strong {{ display: block; font-size: 31px; color: {INK}; }}
.w5-queue small {{ display: block; margin-top: 8px; font-size: 24px; color: #9FB5AA; font-weight: 600; }}
.w5-pill {{
  padding: 10px 16px; border-radius: 12px; background: rgba(229,185,92,.14); color: {AMBER};
  font-size: 23px; font-weight: 800;
}}
.w5-synced-row {{
  position: absolute; left: 42px; top: 472px; width: 1376px; padding: 24px 28px;
  border-radius: 20px; background: #10271F; border: 2px solid #2D5142;
  display: flex; align-items: center; gap: 20px; opacity: 0;
}}
.w5-synced-row strong {{ display: block; font-size: 31px; color: {INK}; }}
.w5-synced-row small {{ display: block; margin-top: 6px; font-size: 24px; color: #9FB5AA; }}
.w5-check {{
  width: 50px; height: 50px; border-radius: 50%; background: rgba(114,199,158,.16);
  color: {MINT}; display: flex; align-items: center; justify-content: center;
  font-size: 32px; font-weight: 800; flex: 0 0 50px;
}}
.w5-toast {{
  position: absolute; left: 42px; top: 620px; width: 1376px; padding: 23px 26px;
  border-radius: 16px; font-size: 27px; line-height: 1.3; font-weight: 750;
}}
.w5-toast.off {{ background: rgba(229,185,92,.12); border: 1px solid #584626; color: #E9C477; opacity: 0; }}
.w5-toast.on {{ background: rgba(114,199,158,.12); border: 1px solid #2D5142; color: #A6E2C2; opacity: 0; }}
.w5-wipe {{
  position: absolute; inset: 0; background: {MINT}; transform-origin: right center;
  opacity: 0; z-index: 120;
}}
"""
    markup = f"""
<div class="app-stage">
  <div class="w5-app">
    {sidebar("sync")}
    <div class="app-header">
      <div class="app-crumb">FACILITY PORTAL &nbsp;›&nbsp; LUTH-LAG</div>
      <h1>Sync Centre</h1>
      <div class="app-sub">Every submission is saved on this device before the network</div>
    </div>
    <div class="w5-conn off"><span class="w5-conn-dot"></span>Offline</div>
    <div class="w5-conn on"><span class="w5-conn-dot"></span>Connected</div>

    <section class="w5-panel">
      <h2>Submission queue</h2>
      <div class="w5-panel-sub">Stable submission IDs prevent duplicate counts on retry</div>

      <div class="w5-status-row">
        <div class="w5-stat connection-stat">
          <span>Connection</span>
          <strong class="w5-stat-offline">Working offline</strong>
          <strong class="w5-stat-online" style="opacity:0;">Connected</strong>
          <small>New records continue to queue on this device</small>
        </div>
        <div class="w5-stat">
          <span>Waiting to sync</span>
          <div class="w5-count-wrap">
            <strong class="w5-count-zero w5-count">0</strong>
            <strong class="w5-count-one w5-count">1</strong>
          </div>
          <small>Saved locally with a stable ID</small>
        </div>
        <div class="w5-stat">
          <span>Needs attention</span>
          <strong>0</strong>
          <small>Nothing rejected by the server</small>
        </div>
      </div>

      <div class="w5-queue">
        <div>
          <strong>SAMPLE Adaeze Okafor</strong>
          <small>Manual encounter · LUTH-LAG-26-01088 · 2026-12-18 · 1F40</small>
        </div>
        <span class="w5-pill">Pending</span>
      </div>
      <div class="w5-synced-row">
        <div class="w5-check">✓</div>
        <div>
          <strong>Queued record synced and aggregated</strong>
          <small>One accepted · zero duplicates · queue empty</small>
        </div>
      </div>

      <div class="w5-toast off">Encounter saved offline. It will sync automatically when this device reconnects.</div>
      <div class="w5-toast on">1 queued record synced and aggregated.</div>
    </section>
  </div>
  <div class="w5-wipe" data-layout-allow-overflow></div>
</div>
"""
    js = """
tl.set(".w5-conn.on", { opacity: 0 }, 0);
tl.to(".w5-conn.off", { opacity: 1, duration: span(.01), ease: "none" }, at(0));
tl.to(".w5-conn.off", { opacity: 0, duration: span(.035), ease: "power2.out" }, at(.09));
tl.fromTo(".w5-conn.on", { opacity: 0, scale: .92 }, { opacity: 1, scale: 1, duration: span(.05), ease: "power4.out" }, at(.09));
tl.to(".w5-stat-offline", { opacity: 0, duration: span(.035), ease: "power2.out" }, at(.09));
tl.to(".w5-stat-online", { opacity: 1, duration: span(.04), ease: "power2.out" }, at(.10));
tl.to(".w5-count-zero", { opacity: 0, duration: span(.03), ease: "power2.out" }, at(.12));
tl.to(".w5-count-one", { opacity: 1, duration: span(.04), ease: "power2.out" }, at(.12));
tl.to(".w5-count-one", { opacity: 0, duration: span(.035), ease: "power2.out" }, at(.40));
tl.to(".w5-count-zero", { opacity: 1, duration: span(.045), ease: "power2.out" }, at(.41));
tl.fromTo(".w5-queue", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: span(.09), ease: "power4.out" }, at(.15));
tl.fromTo(".w5-toast.off", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: span(.08), ease: "power4.out" }, at(.15));
tl.to(".w5-queue", { opacity: 0, y: -20, duration: span(.075), ease: "power3.in" }, at(.51));
tl.to(".w5-toast.off", { opacity: 0, y: -10, duration: span(.05), ease: "power3.in" }, at(.50));
tl.to(".w5-conn.on", { opacity: 1, scale: 1, duration: span(.035), ease: "power2.out" }, at(.50));
tl.fromTo(".w5-toast.on", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: span(.075), ease: "power4.out" }, at(.56));
tl.fromTo(".w5-synced-row", { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: span(.09), ease: "power4.out" }, at(.59));
tl.set(".w5-wipe", { opacity: 1 }, at(.93));
tl.fromTo(".w5-wipe", { scaleX: 0 }, { scaleX: 1, duration: span(.06), ease: "power3.inOut" }, at(.94));
"""
    return scene_shell("workflow-w5", duration, css, markup, js)


def workflow_w6(duration: float) -> str:
    css = f"""
.w6-stage {{
  position: absolute; inset: 0; background: {BG}; color: {INK}; overflow: hidden;
}}
.w6-wipe {{
  position: absolute; inset: 0; background: {MINT}; z-index: 120; transform-origin: left center;
}}
.w6-kicker {{
  position: absolute; left: 110px; top: 68px; font-size: 24px; font-weight: 800;
  letter-spacing: .11em; color: {MINT}; text-transform: uppercase;
}}
.w6-title {{
  position: absolute; left: 110px; top: 106px; font-family: 'Newsreader', serif;
  font-size: 62px; line-height: 1.0; font-weight: 400; color: #FFFDF8;
}}
.w6-sheet {{
  position: absolute; left: 110px; top: 300px; width: 760px; height: 390px;
  border-radius: 20px; overflow: hidden; border: 2px solid #D6D2C7;
  background: #FFFDF8; box-shadow: 0 20px 44px rgba(0,0,0,.22);
}}
.w6-sheet img {{ width: 100%; height: 100%; object-fit: contain; }}
.w6-scan {{
  position: absolute; left: 110px; top: 300px; width: 760px; height: 7px;
  background: {MINT}; box-shadow: 0 0 0 8px rgba(114,199,158,.12); opacity: 0; z-index: 3;
}}
.w6-excel {{
  position: absolute; left: 110px; top: 720px; width: 760px; height: 160px;
  padding: 24px 26px; border-radius: 20px; background: {CARD}; border: 1px solid {BORDER};
  opacity: 0;
}}
.w6-excel small {{ display: block; font-size: 22px; font-weight: 800; letter-spacing: .07em; color: {MINT}; }}
.w6-excel strong {{ display: block; margin-top: 8px; font-size: 27px; line-height: 1.25; color: {INK}; }}
.w6-panel {{
  position: absolute; left: 940px; top: 160px; width: 860px; height: 770px;
  padding: 30px 32px; border-radius: 26px; background: {CARD}; border: 1px solid {BORDER};
  box-shadow: 0 18px 44px rgba(0,0,0,.18);
}}
.w6-panel h2 {{ font-size: 31px; line-height: 1.15; font-weight: 800; color: {INK}; }}
.w6-meta {{ margin-top: 9px; font-size: 24px; font-weight: 750; color: {MINT}; }}
.w6-table-head {{
  display: grid; grid-template-columns: 1.3fr 1fr auto; gap: 14px;
  margin-top: 24px; padding-bottom: 10px; border-bottom: 1px solid {BORDER};
  font-size: 28px; font-weight: 800; letter-spacing: .04em; color: #81968C; text-transform: uppercase;
}}
.w6-row {{
  display: grid; grid-template-columns: 1.3fr 1fr auto; gap: 14px; align-items: center;
  min-height: 92px; margin-top: 12px; padding: 14px 16px; border-radius: 13px;
  background: #101915; border: 1px solid #27352F; opacity: 0;
}}
.w6-row strong {{ font-size: 25px; color: {INK}; line-height: 1.16; }}
.w6-row span {{ font-size: 24px; color: #B7CAC0; font-weight: 650; }}
.w6-code {{
  display: inline-flex; padding: 6px 9px; border-radius: 8px; background: #1B392D;
  color: {MINT}; font-size: 22px; font-weight: 800;
}}
.w6-actions {{
  display: flex; justify-content: space-between; align-items: center; margin-top: 24px;
  opacity: 0;
}}
.w6-commit {{
  padding: 16px 24px; border-radius: 13px; background: {MINT}; color: #092C20;
  font-size: 26px; font-weight: 800;
}}
.w6-note {{ font-size: 23px; color: #8FA49A; font-weight: 650; }}
.w6-toast {{
  position: absolute; left: 940px; top: 820px; width: 860px; padding: 16px 20px;
  border-radius: 14px; background: rgba(114,199,158,.12); border: 1px solid #2D5142;
  color: #A6E2C2; font-size: 24px; font-weight: 750; line-height: 1.3; opacity: 0;
}}
.w6-flood {{
  position: absolute; right: 0; bottom: 0; width: 300px; height: 120px;
  background: #0F1512; border-radius: 30px; opacity: 0; transform-origin: right bottom; z-index: 130;
}}
"""
    markup = f"""
<div class="w6-stage">
  <div class="w6-kicker">Batch intake</div>
  <div class="w6-title">Excel or printed sheet.<br>Same ICD-11 mapping.</div>

  <div class="w6-sheet"><img src="assets/sample-register.png" alt=""></div>
  <div class="w6-scan"></div>
  <div class="w6-excel">
    <small>EXCEL SCHEMA ALSO INCLUDED</small>
    <strong>PatientEncounters · 774 LGAs · 22 ICD-11 reference rows</strong>
  </div>

  <section class="w6-panel">
    <h2>Scanned register · processed on this device</h2>
    <div class="w6-meta">6 rows found · 6 ready · 0 needs review</div>
    <div class="w6-table-head"><span>Patient</span><span>Reported</span><span>ICD-11</span></div>
    <div class="w6-row">
      <strong>SAMPLE Adaeze Okafor</strong><span>Malaria fever</span><span class="w6-code">1F40</span>
    </div>
    <div class="w6-row">
      <strong>SAMPLE Musa Ibrahim</strong><span>High BP</span><span class="w6-code">BA00</span>
    </div>
    <div class="w6-row">
      <strong>SAMPLE Ngozi Eze</strong><span>Typhoid fever</span><span class="w6-code">1A07</span>
    </div>
    <div class="w6-row">
      <strong>SAMPLE Tunde Adeyemi</strong><span>Type 2 diabetes</span><span class="w6-code">5A11</span>
    </div>
    <div class="w6-actions">
      <span class="w6-note">Original image never uploaded</span>
      <span class="w6-commit">Commit 6 rows</span>
    </div>
  </section>
  <div class="w6-toast">6 rows imported · ICD-11 mapped · aggregate updated</div>
  <div class="w6-wipe" data-layout-allow-overflow></div>
  <div class="w6-flood" data-layout-allow-overflow></div>
</div>
"""
    js = """
tl.to(".w6-wipe", { x: 1920, duration: span(.05), ease: "power3.inOut" }, at(0));
tl.fromTo(".w6-sheet", { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: span(.10), ease: "power4.out" }, at(.08));
tl.set(".w6-scan", { opacity: 1 }, at(.10));
tl.fromTo(".w6-scan", { y: 0 }, { y: 378, duration: span(.24), ease: "power2.inOut" }, at(.10));
tl.to(".w6-scan", { opacity: 0, duration: span(.04), ease: "power2.out" }, at(.34));
tl.fromTo(".w6-row", { opacity: 0, x: 32 }, { opacity: 1, x: 0, duration: span(.075), stagger: span(.052), ease: "power4.out" }, at(.18));
tl.fromTo(".w6-excel", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: span(.09), ease: "power4.out" }, at(.46));
tl.fromTo(".w6-actions", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: span(.08), ease: "power4.out" }, at(.58));
tl.fromTo(".w6-toast", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: span(.08), ease: "power4.out" }, at(.68));
tl.set(".w6-flood", { opacity: 1 }, at(.93));
tl.fromTo(".w6-flood", { scale: .7 }, { scale: 12, duration: span(.10), ease: "power3.in" }, at(.93));
"""
    return scene_shell("workflow-w6", duration, css, markup, js)


def workflow_w7(duration: float) -> str:
    css = f"""
.w7-stage {{
  position: absolute; inset: 0; background: #0F1512; color: {INK}; overflow: hidden;
}}
.w7-app {{ position: absolute; inset: 0; transform-origin: center center; }}
.w7-side {{
  position: absolute; left: 0; top: 0; width: 260px; height: 1080px;
  padding: 32px 22px; background: {DEEP}; border-right: 1px solid #1E3A2F;
}}
.w7-brand {{ display: flex; align-items: center; gap: 13px; margin-bottom: 34px; }}
.w7-brand img {{ width: 48px; height: 48px; }}
.w7-brand span {{ font-family: 'Newsreader', serif; font-size: 42px; font-weight: 600; color: #FFFDF8; }}
.w7-nav {{ display: flex; flex-direction: column; gap: 8px; }}
.w7-nav-item {{
  padding: 14px 16px; border-radius: 12px; color: #B6C9BF; font-size: 23px; font-weight: 700;
}}
.w7-nav-item.active {{ background: rgba(255,255,255,.11); color: #FFFDF8; box-shadow: inset 4px 0 0 {MINT}; }}
.w7-side-card {{
  position: absolute; left: 22px; bottom: 28px; width: 216px; padding: 17px;
  border: 1px solid #25483A; border-radius: 15px; background: rgba(255,255,255,.04);
}}
.w7-side-card strong {{ display: block; font-size: 22px; color: {INK}; }}
.w7-side-card small {{ display: block; margin-top: 6px; font-size: 28px; line-height: 1.2; color: #8FA99B; }}
.w7-main {{ position: absolute; left: 260px; top: 0; width: 1660px; height: 1080px; padding: 56px 62px; }}
.w7-crumb {{ font-size: 21px; color: #7F968B; font-weight: 750; }}
.w7-title {{ margin-top: 6px; font-family: 'Newsreader', serif; font-size: 54px; font-weight: 400; line-height: 1; color: #FFFDF8; }}
.w7-sub {{ margin-top: 10px; font-size: 24px; color: {MUTED}; font-weight: 600; }}
.w7-demo {{
  position: absolute; right: 62px; top: 60px; padding: 7px 12px; border-radius: 999px;
  background: rgba(229,185,92,.13); color: {AMBER}; font-size: 20px; font-weight: 800;
}}
.w7-kpis {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px; margin-top: 28px; }}
.w7-kpi {{
  padding: 20px 22px; background: {CARD}; border: 1px solid {BORDER}; border-radius: 17px;
}}
.w7-kpi span {{ display: block; font-size: 21px; font-weight: 750; color: #82978D; }}
.w7-kpi strong {{ display: block; margin-top: 6px; font-family: 'Newsreader', serif; font-size: 46px; line-height: .95; font-weight: 600; color: #FFFDF8; }}
.w7-kpi small {{ display: block; margin-top: 6px; font-size: 19px; color: #81958B; font-weight: 600; }}
.w7-chart {{
  position: absolute; left: 62px; top: 360px; width: 860px; height: 550px;
  padding: 26px 30px; background: {CARD}; border: 1px solid {BORDER}; border-radius: 20px;
}}
.w7-card-kicker {{ font-size: 20px; font-weight: 800; letter-spacing: .08em; color: #82978D; text-transform: uppercase; }}
.w7-card-title {{ margin-top: 5px; font-size: 31px; font-weight: 800; color: {INK}; }}
.w7-bars {{ margin-top: 26px; display: flex; flex-direction: column; gap: 23px; }}
.w7-bar-row {{ display: grid; grid-template-columns: 274px 1fr 86px; gap: 16px; align-items: center; }}
.w7-bar-row span {{ font-size: 25px; font-weight: 750; color: #C4D5CD; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }}
.w7-bar-row strong {{ font-size: 26px; font-weight: 800; color: #FFFDF8; text-align: right; }}
.w7-track {{ height: 16px; border-radius: 99px; background: #24342D; overflow: hidden; }}
.w7-fill {{ height: 100%; border-radius: inherit; background: {MINT}; transform-origin: left center; }}
.w7-demog {{
  position: absolute; left: 960px; top: 360px; width: 640px; height: 238px;
  padding: 25px 28px; background: {CARD}; border: 1px solid {BORDER}; border-radius: 20px;
}}
.w7-bar-row.compact {{ grid-template-columns: 175px 1fr 88px; margin-top: 20px; }}
.w7-bar-row.compact span {{ font-size: 24px; }}
.w7-bar-row.compact strong {{ font-size: 24px; }}
.w7-context {{
  position: absolute; left: 960px; top: 625px; width: 640px; height: 285px;
  padding: 25px 28px; background: {CARD}; border: 1px solid {BORDER}; border-radius: 20px;
}}
.w7-context-title {{ margin-top: 4px; font-size: 28px; font-weight: 800; color: {INK}; }}
.w7-signal {{
  display: flex; justify-content: space-between; gap: 16px; align-items: center;
  margin-top: 16px; padding: 14px 16px; border-radius: 12px; background: #101A16;
  border: 1px solid #26362F;
}}
.w7-signal strong {{ display: block; font-size: 24px; color: #FFFDF8; font-weight: 750; }}
.w7-signal small {{ display: block; margin-top: 4px; font-size: 20px; color: #8FA49A; }}
.w7-signal .delta {{ font-size: 28px; font-weight: 800; white-space: nowrap; }}
.w7-signal .delta.up {{ color: {CLAY}; }}
.w7-signal .delta.down {{ color: {BLUE}; }}
.w7-context-foot {{ margin-top: 15px; font-size: 20px; font-weight: 700; color: #8FA49A; opacity: 0; }}
.w7-foot-note {{
  position: absolute; left: 62px; bottom: 46px; font-size: 20px; color: #7F9289; font-weight: 650;
}}
"""
    markup = f"""
<div class="w7-stage">
  <div class="w7-app">
    <aside class="w7-side">
      <div class="w7-brand"><img src="assets/logo-mark.svg" alt=""><span>toplam</span></div>
      <nav class="w7-nav">
        <div class="w7-nav-item active">Overview</div>
        <div class="w7-nav-item">Disease burden</div>
        <div class="w7-nav-item">Geography</div>
        <div class="w7-nav-item">Age &amp; sex</div>
        <div class="w7-nav-item">Context signals</div>
        <div class="w7-nav-item">Analysis exports</div>
      </nav>
      <div class="w7-side-card">
        <strong>Aggregate-only plane</strong>
        <small>No patient records.</small>
      </div>
    </aside>

    <main class="w7-main">
      <div class="w7-crumb">GOVERNMENT &nbsp;›&nbsp; NATIONAL SURVEILLANCE</div>
      <div class="w7-title">National disease picture</div>
      <div class="w7-sub">De-identified, facility-contributed counts unified to ICD-11</div>
      <div class="w7-demo">SYNTHETIC DEMO DATA</div>

      <div class="w7-kpis">
        <div class="w7-kpi"><span>REPORTED CASES</span><strong>8,752</strong><small>12 months · 2026</small></div>
        <div class="w7-kpi"><span>FACILITIES</span><strong>9</strong><small>Across 9 states</small></div>
        <div class="w7-kpi"><span>LGAs WITH SAFE SIGNAL</span><strong>187</strong><small>Only cells meeting k=5</small></div>
        <div class="w7-kpi"><span>CELLS WITHHELD</span><strong>41</strong><small>Below k=5</small></div>
      </div>

      <section class="w7-chart">
        <div class="w7-card-kicker">Disease popularity</div>
        <div class="w7-card-title">What is being reported most</div>
        <div class="w7-bars">
          <div class="w7-bar-row"><span>Malaria · 1F40</span><div class="w7-track"><div class="w7-fill" style="width:100%;"></div></div><strong>2,301</strong></div>
          <div class="w7-bar-row"><span>Hypertension · BA00</span><div class="w7-track"><div class="w7-fill" style="width:63%;"></div></div><strong>1,450</strong></div>
          <div class="w7-bar-row"><span>Type 2 diabetes · 5A11</span><div class="w7-track"><div class="w7-fill" style="width:38%;"></div></div><strong>878</strong></div>
          <div class="w7-bar-row"><span>Pneumonia · CA40</span><div class="w7-track"><div class="w7-fill" style="width:25%;"></div></div><strong>581</strong></div>
          <div class="w7-bar-row"><span>Typhoid fever · 1A07</span><div class="w7-track"><div class="w7-fill" style="width:23%;"></div></div><strong>526</strong></div>
        </div>
      </section>

      <section class="w7-demog">
        <div class="w7-card-kicker">Age &amp; sex</div>
        <div class="w7-bar-row compact"><span>60+ years</span><div class="w7-track"><div class="w7-fill" style="width:72%;"></div></div><strong>2,463</strong></div>
        <div class="w7-bar-row compact"><span>Female</span><div class="w7-track"><div class="w7-fill" style="width:100%;"></div></div><strong>4,658</strong></div>
      </section>

      <section class="w7-context">
        <div class="w7-card-kicker">Context signals</div>
        <div class="w7-context-title">Observed, not causal</div>
        <div class="w7-signal">
          <div><strong>HIV disease × New sexual partner: Yes</strong><small>40 cases · consistent with national context</small></div>
          <div class="delta up">+24.1 pp</div>
        </div>
        <div class="w7-signal">
          <div><strong>Depression × 7–8 hours sleep</strong><small>55 cases · lower than national share</small></div>
          <div class="delta down">−25.3 pp</div>
        </div>
        <div class="w7-context-foot">National only · quarterly · k ≥ 10 · unadjusted</div>
      </section>
      <div class="w7-foot-note">Aggregate-only view · no patient identifiers · 41 cells withheld below k=5</div>
    </main>
  </div>
</div>
"""
    js = """
tl.fromTo(".w7-app", { scale: 1.035 }, { scale: 1, duration: span(.12), ease: "power2.out" }, at(.01));
tl.fromTo(".w7-kpi", { y: 14 }, { y: 0, duration: span(.09), stagger: span(.025), ease: "power4.out" }, at(.05));
tl.fromTo(".w7-chart", { y: 14 }, { y: 0, duration: span(.10), ease: "power4.out" }, at(.08));
tl.fromTo(".w7-chart .w7-fill", { scaleX: 0 }, { scaleX: 1, duration: span(.14), stagger: span(.03), ease: "power4.out" }, at(.24));
tl.fromTo(".w7-demog", { y: 14 }, { y: 0, duration: span(.10), ease: "power4.out" }, at(.20));
tl.fromTo(".w7-demog .w7-fill", { scaleX: 0 }, { scaleX: 1, duration: span(.14), stagger: span(.06), ease: "power4.out" }, at(.41));
tl.fromTo(".w7-context", { y: 14 }, { y: 0, duration: span(.10), ease: "power4.out" }, at(.30));
tl.fromTo(".w7-signal", { x: 18 }, { x: 0, duration: span(.08), stagger: span(.07), ease: "power4.out" }, at(.60));
tl.fromTo(".w7-context-foot", { opacity: 0 }, { opacity: 1, duration: span(.07), ease: "power2.out" }, at(.76));
"""
    return scene_shell("workflow-w7", duration, css, markup, js)


def workflow_w8(duration: float) -> str:
    css = f"""
.w8-stage {{
  position: absolute; inset: 0; background: {FOREST}; color: #FFFDF8; overflow: hidden;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
}}
.w8-lockup {{ display: flex; align-items: center; gap: 30px; }}
.w8-mark {{ width: 118px; height: 118px; transform-origin: center center; }}
.w8-word {{
  font-family: 'Newsreader', serif; font-size: 128px; line-height: .9; font-weight: 600;
  letter-spacing: -.035em; color: #FFFDF8; transform-origin: left center;
}}
.w8-line {{
  margin-top: 44px; font-family: 'Newsreader', serif; font-size: 56px; font-weight: 400;
  color: {MINT}; opacity: 0;
}}
.w8-sub {{
  margin-top: 24px; font-size: 28px; color: #A9BDB4; font-weight: 650; opacity: 0;
}}
"""
    markup = """
<div class="w8-stage">
  <div class="w8-lockup">
    <img class="w8-mark" src="assets/logo-mark.svg" alt="Toplam">
    <div class="w8-word">toplam</div>
  </div>
  <div class="w8-line">Record once. Count safely.</div>
  <div class="w8-sub">Facility portal · Government portal</div>
</div>
"""
    js = """
tl.fromTo(".w8-mark", { scale: 1.08, opacity: .8 }, { scale: 1, opacity: 1, duration: span(.10), ease: "power4.out" }, at(.01));
tl.fromTo(".w8-word", { scaleX: 0 }, { scaleX: 1, duration: span(.14), ease: "power4.out" }, at(.05));
tl.fromTo(".w8-line", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: span(.14), ease: "power4.out" }, at(.18));
tl.fromTo(".w8-sub", { opacity: 0 }, { opacity: 1, duration: span(.10), ease: "power2.out" }, at(.29));
"""
    return scene_shell("workflow-w8", duration, css, markup, js)
