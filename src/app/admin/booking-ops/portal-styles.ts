export const portalStyles = `
:root {
  color-scheme: light;
  --ink: #182b38;
  --muted: #536674;
  --line: #dce3e8;
  --surface: #ffffff;
  --wash: #f2f5f7;
  --navy: #182c3a;
  --accent: #e0bb7d;
  --green: #215849;
  --green-light: #e8f3ed;
  --amber: #79521f;
  --amber-light: #f9efdd;
  --red: #8c3736;
  --red-light: #faeeed;
  --radius: 14px;
  --shadow: 0 2px 6px #182b3808;
  font: 15px/1.5 'Segoe UI', system-ui, sans-serif;
  color: var(--ink);
  background: var(--wash);
}
* { box-sizing: border-box; }
body { margin: 0; min-width: 280px; }
body, input, select, button { font-variant-numeric: tabular-nums; }
a { color: inherit; }
button, input, select { font: inherit; }
h1, h2, h3, p, dl, dd { margin: 0; }
:focus-visible { outline: 3px solid #24769e; outline-offset: 3px; }
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; }
.skip-link { position: fixed; z-index: 5; top: 8px; left: 8px; padding: 10px 14px; background: var(--surface); transform: translateY(-150%); }
.skip-link:focus { transform: translateY(0); }
.masthead { background: var(--navy); color: #fff; border-bottom: 3px solid #bf9657; }
.masthead-inner, .page-shell { width: min(1240px, calc(100% - 64px)); margin-inline: auto; }
.masthead-inner { display: flex; justify-content: space-between; align-items: center; gap: 24px; min-height: 74px; padding-block: 12px; }
.brand { display: flex; align-items: center; gap: 12px; min-width: 0; }
.brand-mark { display: block; flex: 0 0 auto; width: 56px; height: auto; border-radius: 2px; }
.brand-name { font: 23px/1.08 Georgia, serif; }
.brand-property { margin-top: 3px; color: #cad5db; font-size: 11px; letter-spacing: .085em; text-transform: uppercase; }
.portal-nav { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
.portal-nav a { display: inline-flex; min-height: 44px; align-items: center; padding: 8px 12px; border-radius: 7px; color: #e6edf1; font-size: 14px; font-weight: 600; text-decoration: none; }
.portal-nav a:hover, .portal-nav a:focus-visible { background: #ffffff17; color: #fff; }
.portal-nav a[aria-current='page'] { color: #fff; background: #ffffff1d; box-shadow: inset 0 -2px var(--accent); }
.portal-nav a:focus-visible { outline-color: var(--accent); }
.page-shell { padding-block: 32px 64px; }
.page-heading { display: flex; justify-content: space-between; align-items: end; gap: 20px; margin-block: 4px 26px; }
h1 { font-size: clamp(29px, 4vw, 43px); line-height: 1.12; letter-spacing: -.04em; font-weight: 680; }
.page-heading p { color: var(--muted); margin-top: 8px; }
.hotel-date { flex: 0 0 auto; text-align: right; color: var(--muted); font-size: 12px; }
.hotel-date time { display: block; color: var(--ink); font-size: 15px; font-weight: 650; }
.notice { display: flex; align-items: start; gap: 10px; padding: 13px 16px; margin-bottom: 20px; border: 1px solid #c7e1d2; border-radius: 9px; background: var(--green-light); color: var(--green); font-weight: 650; }
.notice-error { border-color: #ebcecb; background: var(--red-light); color: var(--red); }
.workspace-grid { display: grid; grid-template-columns: minmax(290px, 352px) minmax(0, 1fr); gap: 22px; align-items: start; }
.panel { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); min-width: 0; }
.panel-heading { padding: 20px 22px 17px; border-bottom: 1px solid var(--line); }
.panel-heading h2, .section-heading h2 { font-size: 20px; line-height: 1.25; letter-spacing: -.027em; }
.panel-heading p, .section-heading p, .hint { margin-top: 5px; font-size: 13px; color: var(--muted); }
.allocation-form { display: grid; gap: 16px; padding: 20px 22px 22px; }
.form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.field { display: grid; align-content: start; gap: 6px; min-width: 0; }
.field label { font-size: 13px; font-weight: 650; }
.field label span { font-size: 12px; color: var(--muted); font-weight: 400; }
.field input, .field select { width: 100%; min-width: 0; min-height: 44px; padding: 7px 10px; border: 1px solid #bdcbd5; border-radius: 8px; background: #fff; color: var(--ink); }
.field input:is(:hover, :focus), .field select:is(:hover, :focus) { border-color: #4f778c; }
.hint { line-height: 1.45; }
.allocation-hint { margin: 0; padding: 12px 13px; border-radius: 8px; background: var(--wash); }
.allocation-form .button { width: 100%; }
.settings-help { margin-bottom: 17px; color: var(--muted); }
.settings-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
.meal-settings { grid-column: 1 / -1; }
.meal-settings input { max-width: 240px; }
.settings-form { display: grid; gap: 15px; padding: 18px 22px 21px; }
.settings-fields { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.settings-form .button { justify-self: start; }
.legacy-panel { margin-top: 18px; }
.legacy-panel summary { padding: 16px 20px; font-weight: 650; cursor: pointer; }
.legacy-help { margin: 0; padding: 0 20px 12px; }
.legacy-scroll { max-height: 280px; }
.legacy-table { width: 100%; border-spacing: 0; font-size: 13px; text-align: left; }
.legacy-table th, .legacy-table td { padding: 8px 12px; border-top: 1px solid var(--line); }
.legacy-table th { background: var(--wash); }
.legacy-table .numeric { text-align: right; }
.button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 42px; padding: 8px 14px; border: 1px solid transparent; border-radius: 8px; background: #21485b; color: #fff; font-size: 13px; font-weight: 690; text-decoration: none; cursor: pointer; text-align: center; }
.button:hover { background: #173747; }
.button-subtle { background: #fff; color: #21485b; border-color: #bdcbd5; }
.button-subtle:hover { background: #ebf2f5; }
.button-danger { background: #fff; color: var(--red); border-color: #e8c7c5; }
.button-danger:hover { background: var(--red-light); }
.table-scroll { max-height: 465px; overflow: auto; overscroll-behavior: contain; border-radius: 0 0 var(--radius) var(--radius); }
.inventory-table { width: 100%; border-spacing: 0; text-align: left; font-size: 14px; }
.inventory-table th { position: sticky; top: 0; z-index: 1; background: #f6f8fa; color: var(--muted); font-size: 12px; font-weight: 700; white-space: nowrap; }
.inventory-table th, .inventory-table td { padding: 9px 12px; border-bottom: 1px solid #e8edf0; vertical-align: middle; }
.inventory-table :is(th, td):first-child { padding-left: 20px; }
.inventory-table :is(th, td):last-child { padding-right: 20px; }
.inventory-table tbody tr:last-child td { border-bottom: 0; }
.inventory-table tbody tr:hover { background: #f8fafb; }
.inventory-table .numeric { text-align: right; }
.inventory-date, .inventory-room { font-weight: 650; }
.inventory-date { white-space: nowrap; }
.inventory-table td.inventory-edit { text-align: right; }
.edit-link { display: inline-flex; min-height: 36px; align-items: center; padding: 3px 9px; border-radius: 6px; color: #26536a; font-size: 13px; font-weight: 650; text-underline-offset: 3px; }
.edit-link:hover { background: #eaf2f5; }
.pill { display: inline-flex; align-items: center; width: fit-content; padding: 3px 9px; border-radius: 999px; background: #eaf0f3; color: #425966; font-size: 12px; font-weight: 690; white-space: nowrap; }
.pill-positive { background: var(--green-light); color: var(--green); }
.pill-attention { background: var(--amber-light); color: var(--amber); }
.pill-closed { background: var(--red-light); color: var(--red); }
.empty-state { padding: 19px 22px; color: var(--muted); }
.booking-section { margin-top: 33px; }
.section-heading { margin-bottom: 13px; }
.section-heading h2 { font-size: 23px; }
.reservation-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.reservation-card { padding: 17px 19px; }
.reservation-header { display: flex; justify-content: space-between; align-items: start; gap: 8px; }
.reservation-header h3 { font-size: 16px; line-height: 1.35; overflow-wrap: anywhere; }
.reference { margin-top: 3px; font-size: 12px; color: var(--muted); overflow-wrap: anywhere; }
.reservation-detail { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 16px; margin-top: 14px; }
.reservation-detail div { min-width: 0; }
.reservation-detail dt { margin-bottom: 2px; color: var(--muted); font-size: 12px; }
.reservation-detail dd { font-size: 13px; font-weight: 600; overflow-wrap: anywhere; }
.reservation-detail .wide { grid-column: 1 / -1; }
.reservation-detail .payment-reference { display: block; margin-top: 2px; font-weight: 400; }
.reservation-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 15px; padding-top: 13px; border-top: 1px solid var(--line); }
.advance-actions { align-items: end; }
.advance-actions .field { flex: 1 1 130px; max-width: 220px; font-size: 13px; font-weight: 650; }
.advance-note { flex-basis: 100%; margin: 0; font-size: 13px; color: var(--muted); }
.message-shell { width: min(510px, 100%); margin: clamp(14px, 10vh, 76px) auto 0; padding: 25px; }
.message-shell h1 { font-size: clamp(24px, 5vw, 32px); }
.message-shell p { color: var(--muted); margin-top: 10px; }
section[id] { scroll-margin-top: 14px; }
@media (max-width: 980px) {
  .masthead-inner, .page-shell { width: min(100% - 40px, 1240px); }
  .workspace-grid { grid-template-columns: 1fr; }
  .allocation-form { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .allocation-form .form-grid { grid-column: 2; grid-row: 1; }
  .allocation-form .allocation-hint { grid-column: 1 / -1; }
  .allocation-form .button { grid-column: 1 / -1; width: fit-content; }
  .settings-grid { grid-template-columns: 1fr; }
  .table-scroll { max-height: 480px; }
}
@media (max-width: 600px) {
  .masthead-inner, .page-shell { width: calc(100% - 28px); }
  .masthead-inner { align-items: flex-start; flex-direction: column; gap: 5px; }
  .portal-nav { margin-left: -8px; }
  .portal-nav a { padding-inline: 8px; font-size: 13px; }
  .page-shell { padding-block: 22px 38px; }
  .page-heading { align-items: start; flex-direction: column; gap: 9px; margin-bottom: 18px; }
  .hotel-date { text-align: left; }
  .hotel-date time { display: inline; margin-left: 4px; font-size: 13px; }
  .workspace-grid { gap: 14px; }
  .panel-heading, .allocation-form { padding: 16px; }
  .allocation-form { display: grid; grid-template-columns: 1fr; gap: 13px; }
  .allocation-form .form-grid { grid-column: 1; grid-row: auto; }
  .allocation-form .button { width: 100%; min-height: 44px; }
  .settings-form { padding: 16px; }
  .settings-form .button { min-height: 44px; width: 100%; }
  .settings-fields { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .settings-fields .field:last-child { grid-column: 1 / -1; }
  .table-scroll { max-height: 500px; }
  .inventory-table, .inventory-table tbody { display: block; }
  .inventory-table thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .inventory-table tr { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px 8px; padding: 10px 16px 11px; border-bottom: 1px solid #e8edf0; }
  .inventory-table tbody tr:last-child { border-bottom: 0; }
  .inventory-table td, .inventory-table :is(td:first-child, td:last-child) { border: 0; padding: 0; }
  .inventory-date { grid-column: 1 / 4; grid-row: 1; align-self: center; }
  .inventory-room { grid-column: 1 / -1; grid-row: 2; overflow-wrap: anywhere; }
  .inventory-table .numeric { text-align: left; }
  .numeric::before { content: attr(data-label); display: block; color: var(--muted); font-size: 11px; font-weight: 600; }
  .inventory-edit { grid-column: 4; grid-row: 1; }
  .edit-link { min-height: 44px; margin-block: -4px; }
  .reservation-grid { grid-template-columns: 1fr; }
  .reservation-card { padding: 15px 16px; }
  .booking-section { margin-top: 24px; }
}
@media (max-width: 350px) {
  .form-grid { grid-template-columns: 1fr; }
  .reservation-detail { grid-template-columns: 1fr; }
}
`;
