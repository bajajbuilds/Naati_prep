import nodemailer from 'nodemailer';
import { site } from './http.js';
import { makePlan, niceDate } from '../src/lib/plan.js';

// The address belongs in GMAIL_ADDRESS and the app password in GMAIL_APP_PASSWORD. Each is recognised by its shape,
// so the emails also work if the two were saved under each other's names or under GMAIL_SENDER.
const saved = () => [process.env.GMAIL_ADDRESS, process.env.GMAIL_APP_PASSWORD, process.env.GMAIL_SENDER].map((x) => (x || '').trim());
const address = () => saved().find((x) => x.includes('@'));
const password = () => saved().map((x) => x.replace(/\s/g, '')).find((x) => /^[a-z]{16}$/i.test(x));
export const hasMail = () => !!(address() && password());
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const INK = '#14213d', SOFT = '#5a6478', TEAL = '#0b5d57', RULE = '#dfe4ee';

export function planEmail(p, token) {
  const plan = makePlan(p), base = site(), mine = `${base}/plan#k=${token}`, hrs = (m) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);
  const goals = `${p.target} out of 90 in ${plan.langName}`;
  const when = !p.exam || plan.left <= 0 ? 'You have not given a test date yet, so this plan covers four weeks from today.' : plan.reachesExam ? `Your test is on ${niceDate(p.exam, { weekday: 'long', day: 'numeric', month: 'long' })}, in ${plan.left} ${plan.left === 1 ? 'day' : 'days'}. The plan runs until the day before.` : `Your test is on ${niceDate(p.exam, { day: 'numeric', month: 'long', year: 'numeric' })}. This plan covers the next four weeks. When you finish it, you can make the next one on your plan page.`;
  const why = plan.why;
  const weeks = plan.weeks.map((w) => `<h2 style="font-size:19px;margin:32px 0 2px;color:${INK}">Week ${w.n}: ${w.title}</h2><p style="margin:0 0 10px;color:${SOFT}">${niceDate(w.from)} to ${niceDate(w.to)}. ${w.about}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${w.days.map((d) => `<tr><td valign="top" width="84" style="padding:10px 10px 10px 0;border-top:1px solid ${RULE};color:${SOFT};font-size:14px">${niceDate(d.date)}</td><td valign="top" style="padding:10px 0;border-top:1px solid ${RULE}">${d.tasks.map((x) => `<div style="margin:0 0 6px">${x.to ? `<a href="${base}${x.to}" style="color:${TEAL}">${esc(x.text)}</a> <span style="color:${SOFT};font-size:13px">${hrs(x.mins)}</span>` : `<span style="color:${SOFT}">${esc(x.text)}</span>`}</div>`).join('')}</td></tr>`).join('')}</table>`).join('');
  const html = `<!doctype html><html><body style="margin:0;background:#ffffff"><div style="max-width:620px;margin:0 auto;padding:24px 18px;font:16px/1.5 Arial,Helvetica,sans-serif;color:${INK}">
<h1 style="font-size:24px;margin:0 0 12px">${esc(p.name)}, here is your NAATI CCL plan</h1><p>Your target: <b>${goals}</b>. ${when} ${why}</p>
<p style="margin:22px 0"><a href="${mine}" style="background:${TEAL};color:#ffffff;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block">Open my plan</a></p>
<p style="color:${SOFT};font-size:14px">This button is your personal key. It signs you in on any phone or computer, so do not forward this email. Tick off tasks and see your results on the plan page.</p>${weeks}
<p style="margin-top:32px;color:${SOFT};font-size:13px">You are receiving this because somebody entered this address at ${base.replace('https://', '')}. If it was not you, ignore this email. The details are deleted after 7 days unless the button is used. You can delete your account at any time at the bottom of your plan page.</p></div></body></html>`;
  const text = `${p.name}, here is your NAATI CCL plan\n\nTarget: ${goals}. ${when} ${why}\n\nOpen my plan: ${mine}\nThis link is your personal key, so do not forward this email.\n\n${plan.weeks.map((w) => `WEEK ${w.n}: ${w.title.toUpperCase()}\n${w.days.map((d) => `${niceDate(d.date)}\n${d.tasks.map((x) => `  - ${x.text}${x.to ? `\n    ${base}${x.to}` : ''}`).join('\n')}`).join('\n')}`).join('\n\n')}\n\nIf you did not ask for this, ignore this email. The details are deleted after 7 days.`;
  return { subject: `Your NAATI CCL study plan: ${plan.length === 28 ? 'the next four weeks' : `${plan.length} ${plan.length === 1 ? 'day' : 'days'} to go`}`, html, text };
}

const transport = () => {
  const local = process.env.SMTP_TEST_PORT; // only for tests on this computer
  return nodemailer.createTransport(local ? { host: '127.0.0.1', port: +local, secure: false, ignoreTLS: true } : { host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: address(), pass: password() }, connectionTimeout: 10000, socketTimeout: 15000 });
};
export const deliver = ({ name, to, ...mail }) => transport().sendMail({ from: { name, address: address() }, to: { name: '', address: to }, ...mail });
/** Signs in to Gmail without sending anything. */
export const mailWorks = () => transport().verify().then(() => true, (e) => { console.warn('Gmail check:', e.code || '', e.responseCode || ''); return false; });
export const sendPlan = (p, email, token) => deliver({ name: 'CCL Prep', to: email, ...planEmail(p, token) });
