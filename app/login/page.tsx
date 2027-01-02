"use client";

import { login } from "./actions";
import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useFormStatus } from "react-dom";

const icons: Record<string, ReactNode> = {
  sprout: <><path d="M12 22v-8m0 2C12 9 8 5 2 5c0 7 4 11 10 11Zm0 2c0-7 4-11 10-11 0 7-4 11-10 11Z" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2" /></>,
  eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="2.5" /></>,
  hidden: <><path d="m3 3 18 18M10.6 6.1 12 6c6.5 0 10 6 10 6a14 14 0 0 1-3 3.3M6.1 7.2C3.4 9 2 12 2 12s3.5 6 10 6c1.5 0 2.8-.3 4-.9" /></>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.4 9a2.6 2.6 0 0 1 5.2 0c0 2-2.6 2-2.6 4m0 3h.01" /></>,
  close: <path d="m6 6 12 12M18 6 6 18" />,
}

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">{icons[name]}</svg>
}

const fieldStyle = 'h-[54px] w-full rounded-[11px] border border-[#cdd6c9] bg-white pl-12 pr-4 text-[15px] text-ink placeholder:text-[#596858] hover:border-[#829780] focus:border-pine focus:outline-none focus:ring-2 focus:ring-pine/20'

function LoginSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex min-h-[54px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[11px] bg-[#b04141] px-5 py-3 text-[15px] font-semibold text-white hover:bg-[#852d2d] disabled:cursor-wait disabled:opacity-70"
    >
      {pending ? (
        <>
          <span
            aria-hidden="true"
            className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white"
          />
          Signing in…
        </>
      ) : (
        <>
          Sign in <Icon name="arrow" size={18} />
        </>
      )}
    </button>
  );
}

function LoginPendingOverlay() {
  const { pending } = useFormStatus();
  if (!pending) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[100] grid place-items-center bg-paper/95 p-6 text-center backdrop-blur-sm"
    >
      <div className="grid justify-items-center gap-4">
        <span
          aria-hidden="true"
          className="size-10 animate-spin rounded-full border-4 border-line border-t-pine"
        />
        <p className="text-lg font-extrabold text-ink">Signing you in…</p>
        <p className="text-sm text-muted">Please wait while we open your dashboard.</p>
      </div>
    </div>
  );
}

export default function App() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [imageFailed, setImageFailed] = useState(false)
  const [panel, setPanel] = useState<'help' | 'reset'>('help')
  const [forgotPasswordNumber, setForgotPasswordNumber] = useState('')
  const [contactNumberError, setContactNumberError] = useState('')
  const [resetMessage, setResetMessage] = useState('')
  const [resetUrl, setResetUrl] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    let active = true;

    fetch('/contact-numbers.json')
      .then(async (response) => {
        if (!response.ok) throw new Error('Could not load contact numbers.');
        const contacts: unknown = await response.json();
        if (
          typeof contacts !== 'object' ||
          contacts === null ||
          !('forgotPasswordWhatsApp' in contacts) ||
          typeof contacts.forgotPasswordWhatsApp !== 'string' ||
          !/^\d{8,15}$/.test(contacts.forgotPasswordWhatsApp)
        ) {
          throw new Error('The password reset contact number is invalid.');
        }
        return contacts.forgotPasswordWhatsApp;
      })
      .then((number) => {
        if (active) setForgotPasswordNumber(number);
      })
      .catch(() => {
        if (active) setContactNumberError('WhatsApp contact details are unavailable. Please try again later.');
      });

    return () => {
      active = false;
    };
  }, []);

  function openPanel(next: 'help' | 'reset') {
    setPanel(next)
    setResetMessage('')
    setResetUrl('')
    dialog.current?.showModal()
  }

  function sendPasswordHelp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!forgotPasswordNumber) {
      setResetMessage(contactNumberError || 'WhatsApp contact details are still loading. Please try again.');
      return;
    }

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get('resetEmail') ?? '').trim();
    const phone = String(formData.get('resetPhone') ?? '').trim();
    const studentId = String(formData.get('studentId') ?? '').trim();
    const request = [
      'Password reset request',
      `Email: ${email}`,
      `Phone: ${phone}`,
      `Student ID: ${studentId}`,
    ].join('\n');

    const whatsappUrl = `https://wa.me/${forgotPasswordNumber}?text=${encodeURIComponent(request)}`;
    setResetUrl(whatsappUrl);
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    setResetMessage('If WhatsApp did not open automatically, use the link below. Review the request and press Send.');
  }

  return (
    <main className="grid w-full flex-1 min-h-svh bg-paper p-3 text-ink sm:p-5 lg:grid-cols-[minmax(0,0.96fr)_minmax(0,1.04fr)]">
      <section aria-label="About Canopy" className="relative isolate flex min-h-[clamp(300px,52svh,395px)] flex-col justify-between overflow-hidden rounded-[22px] bg-[#122d21] p-7 text-white sm:p-10 lg:min-h-[calc(100svh-40px)] xl:p-[52px]">
        {!imageFailed && <img src="/dasundp.webp" alt="" fetchPriority="high" onError={() => setImageFailed(true)} className="absolute inset-0 -z-20 h-full w-full object-cover object-[center_54%]" />}
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(6,27,18,0.56),transparent_36%,rgba(5,23,15,0.7)_67%,rgba(5,23,15,0.94))]" />
        

        
      </section>

      <section aria-labelledby="login-heading" className="flex min-w-0 flex-col px-3 sm:px-8 xl:px-12">
        <header className="flex justify-end pt-3 lg:pt-4">
          <button type="button" onClick={() => openPanel('help')} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-[#cdd6c9] px-4 text-sm font-semibold text-pine hover:bg-[#e9efe2]"><Icon name="help" size={18} /> Need help?</button>
        </header>
        <div className="flex grow items-center justify-center py-8 sm:py-12 lg:py-8">
          <div className="w-full max-w-[416px]">
            
            <h1 id="login-heading" className="font-display text-[clamp(2.65rem,4vw,3.75rem)] leading-none font-medium tracking-[-0.055em]">Welcome back</h1>
            <p className="mt-3 text-base leading-relaxed text-muted">Sign in to continue learning.</p>

            <form action={login} className="mt-8">
              <LoginPendingOverlay />
              <div>
                <label htmlFor="username" className="mb-2 block text-sm font-semibold">Username</label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-[#57705a]"><Icon name="mail" size={19} /></span>
                  <input id="username" name="username" type="text" autoComplete="username" placeholder="Your username" required value={email} onChange={(event) => { setEmail(event.target.value); setMessage('') }} className={fieldStyle} />
                </div>
              </div>
              <div className="mt-5">
                <label htmlFor="password" className="mb-2 block text-sm font-semibold">Password</label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-[#57705a]"><Icon name="lock" size={19} /></span>
                  <input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" required value={password} onChange={(event) => { setPassword(event.target.value); setMessage('') }} className={`${fieldStyle} pr-14`} />
                  <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-controls="password" onClick={() => setShowPassword(!showPassword)} className="absolute top-1/2 right-1 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-[#49614e] hover:bg-[#eef3e9]"><Icon name={showPassword ? 'hidden' : 'eye'} size={19} /></button>
                </div>
              </div>
              <div className="mb-3 mt-1 flex justify-end">
                <button type="button" onClick={() => openPanel('reset')} className="min-h-11 cursor-pointer rounded text-sm font-semibold text-pine hover:underline">Forgot password?</button>
              </div>
              <LoginSubmitButton />
              {message && <p role="status" className="mt-4 rounded-lg bg-[#e7efdd] p-3 text-sm leading-relaxed text-pine">{message}</p>}
            </form>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-center gap-x-2 border-t border-[#dbe2d6] py-4 text-sm text-muted">
           © 2027 ODworks 
        </footer>
      </section>

      <dialog ref={dialog} aria-labelledby="dialog-heading" className="fixed inset-0 m-auto w-[min(420px,calc(100%-2rem))] rounded-2xl border border-[#cdd6c9] bg-paper p-6 text-ink shadow-xl backdrop:bg-[#11291e]/65 sm:p-8">
        <div className="flex items-start justify-between gap-3">
          <h2 id="dialog-heading" className="pt-1 font-display text-[30px] leading-tight tracking-tight">{panel === 'reset' ? 'Reset your password' : 'Sign-in help'}</h2>
          <form method="dialog">
            <button autoFocus aria-label="Close dialog" className="grid size-11 cursor-pointer place-items-center rounded-lg text-pine hover:bg-[#e7efdd]"><Icon name="close" /></button>
          </form>
        </div>
        {panel === 'reset' ? (
          <>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">
              Enter your account details. WhatsApp will open with a pre-filled request for you to review and send.
            </p>
            <form onSubmit={sendPasswordHelp} className="mt-5 grid gap-4">
              <label className="label">
                Email
                <input className="field" type="email" name="resetEmail" autoComplete="email" required />
              </label>
              <label className="label">
                Phone number
                <input className="field" type="tel" name="resetPhone" autoComplete="tel" required />
              </label>
              <label className="label">
                Student ID
                <input className="field" type="text" name="studentId" autoComplete="off" required />
              </label>
              {resetMessage && (
                <div role="status" className="grid gap-3 rounded-lg bg-[#e7efdd] p-3 text-sm leading-relaxed text-pine">
                  <p>{resetMessage}</p>
                  {resetUrl && (
                    <a className="btn w-full" href={resetUrl} target="_blank" rel="noreferrer">
                      Open WhatsApp
                    </a>
                  )}
                </div>
              )}
              <button className="btn" type="submit">Continue to WhatsApp</button>
            </form>
          </>
        ) : (
          <p className="mt-3 text-[15px] leading-relaxed text-muted">
            For a live LMS account, use the email address provided by your school or organization. If you can’t access your account, contact your learning administrator.
          </p>
        )}
      </dialog>
    </main>
  )
}
