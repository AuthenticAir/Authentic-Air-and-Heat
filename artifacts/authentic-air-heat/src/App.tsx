import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, useLocation, Router as WouterRouter, Link } from 'wouter';
import { ArrowRight, Menu, Phone, Send, ShieldCheck, X } from 'lucide-react';

const queryClient = new QueryClient();
const phone = '(941) 526-7783';
const email = 'Authentic1@comcast.net';
const phoneLink = 'tel:+19415267783';
const emailLink = 'mailto:Authentic1@comcast.net';
const pages = [
  { href: '/', label: 'Overview' },
  { href: '/services/repair', label: 'AC Repair' },
  { href: '/services/installation', label: 'Installation' },
  { href: '/services/maintenance-heating', label: 'Maintenance & Heating' },
  { href: '/services/ductwork-and-air', label: 'Ductwork & Air' },
  { href: '/about', label: 'About' },
  { href: '/policies', label: 'Policies' },
  { href: '/contact', label: 'Contact' },
];

const pageContent: Record<string, { title: string; kicker: string; intro: string; description: string; sections: { title: string; body: string; items?: string[] }[] }> = {
  '/services/repair': {
    title: 'Residential AC repair', kicker: 'Air conditioning · diagnosis · water issues',
    intro: 'When cooling stops, starts acting strangely, or leaves water where it should not, a careful diagnosis is the place to begin.',
    description: 'AC repair and diagnosis for homeowners in Sarasota and Manatee Counties and surrounding communities.',
    sections: [
      { title: 'Start with the cause', body: 'Cooling failures can come from electrical, airflow, refrigerant, drainage or control problems. We investigate the system and explain what we find before discussing repair options.', items: ['No-starts, breaker and electrical troubleshooting', 'Short cycling, uneven temperatures, odors, humidity and high-bill investigations', 'Frozen coils or lines, noise, controls and thermostat concerns'] },
      { title: 'System components', body: 'Repair work can address central air-conditioning components and the connections that keep them working together.', items: ['Capacitors, contactors, compressors, condenser and blower motors', 'Coils, TXVs and other metering devices, control boards and disconnects', 'Line sets and refrigerant leak investigation, recovery and recharge—including R-22 legacy systems, R-410A, R-454B and R-32'] },
      { title: 'Condensate and water concerns', body: 'A clogged drain or failed safety device can let condensate collect where it does not belong. We service the parts of the HVAC system that move and manage condensate.', items: ['Drain lines, float and safety switches', 'Drain pans and condensate pumps', 'HVAC-related water leaks'] },
    ],
  },
  '/services/installation': {
    title: 'Air conditioning installation', kicker: 'System replacement · new construction · ductless',
    intro: 'A new system should fit the home—not just the opening left by the old equipment. We help homeowners consider sizing, layout and equipment options.',
    description: 'Central air and heat-pump replacement, new installations and residential ductless systems.',
    sections: [
      { title: 'Replacement and new systems', body: 'We install and replace residential central air-conditioning and heat-pump systems, including matched air handlers and outdoor condensers. New construction, remodels and additions are also part of our residential work.', items: ['Central AC, heat pumps, air handlers and condensers', 'Ductless single-zone and multi-zone mini-splits for garages, lanais, Florida rooms, additions, workshops, sheds and in-law suites', 'Packaged and window units'] },
      { title: 'Sizing and system choices', body: 'Equipment selection starts with the home and how it is used. Manual J sizing helps inform capacity decisions; we can discuss SEER2, variable-speed and inverter options in plain language.', items: ['Manual J load calculations', 'SEER2 and variable-speed/inverter upgrades', 'Thermostat, airflow and system compatibility'] },
      { title: 'Installation details', body: 'A complete installation includes more than the equipment. We plan for the supporting work required for a safe, properly fitted residential system.', items: ['Equipment pads, tie-downs and elevated stands', 'Permits, old equipment removal and refrigerant recovery', 'New construction, remodels and additions'] },
    ],
  },
  '/services/maintenance-heating': {
    title: 'HVAC maintenance & heating', kicker: 'Seasonal care · heat pumps · home comfort',
    intro: 'Routine attention can help keep a residential system clean and operating as intended through Florida’s cooling season and the cooler months.',
    description: 'Seasonal maintenance, residential heating and heat-pump service for local homeowners.',
    sections: [
      { title: 'Seasonal maintenance', body: 'Tune-ups and maintenance agreements offer a practical way to keep up with the system’s basic service needs. Ask us what a visit includes and whether an agreement suits your home.', items: ['Coil, filter and condensate-drain cleaning', 'Refrigerant and electrical checks', 'Blower cleaning, thermostat calibration and pre-summer AC checkups', 'Maintenance agreements with priority scheduling'] },
      { title: 'Second-home seasonal checks', body: 'Rental and vacation homes may be unoccupied for stretches of the year. Seasonal HVAC checks can help owners keep an eye on system operation between stays.', items: ['Rental-property and landlord maintenance contracts', 'Seasonal and vacation-home system checks', 'Cooling-system upkeep'] },
      { title: 'Residential heating', body: 'Heating service includes common heat-pump systems as well as other residential heating configurations.', items: ['Heat pumps, heat strips and auxiliary or emergency heat', 'Reversing valves and defrost controls', 'Gas furnaces, dual-fuel systems and supplemental mini-split heat'] },
    ],
  },
  '/services/ductwork-and-air': {
    title: 'Ductwork & indoor air', kicker: 'Air distribution · ventilation · controls',
    intro: 'Comfort depends on the path air takes through a home. We work on residential duct systems, HVAC-focused filtration and ventilation, and the controls around them.',
    description: 'Residential ductwork, HVAC filtration, ventilation, controls and storm preparation.',
    sections: [
      { title: 'Ducts and airflow', body: 'Duct design, condition and balance all affect how air reaches a room. We can inspect, repair or improve existing ductwork and related air-distribution components.', items: ['Duct inspection, repair, replacement, sealing and insulation', 'Duct design, rerouting, returns, vents, registers and grilles', 'Leakage and static-pressure testing, airflow balancing and zoning with dampers and multiple thermostats', 'Duct cleaning and dryer-vent cleaning'] },
      { title: 'HVAC-focused indoor air and ventilation', body: 'Options depend on the existing equipment and home. We discuss HVAC-integrated approaches to filtration, fresh air and odor concerns.', items: ['UV-C and HEPA filtration', 'ERV/HRV fresh-air ventilation', 'HVAC mold and mildew prevention and odor elimination'] },
      { title: 'Controls, attic and storm readiness', body: 'We service residential thermostats and zoning controls, along with ventilation and attic equipment connected to the home.', items: ['Smart, programmable, Wi-Fi and humidity-control thermostats; zoning controls', 'Attic and solar fans, bath and kitchen exhaust, attic insulation', 'HVAC hurricane preparation and post-storm inspections or restarts'] },
    ],
  },
  '/about': {
    title: 'Local HVAC service since 1996', kicker: 'Authentic Air & Heat, Inc. · Residential HVAC',
    intro: 'Authentic Air & Heat, Inc. has served homeowners since 1996. We remain focused on residential heating and cooling in Sarasota and Manatee Counties and surrounding communities.',
    description: 'Learn about Authentic Air & Heat, Inc., serving local homeowners since 1996.',
    sections: [
      { title: 'A local residential contractor', body: 'The work is centered on homes: diagnosing cooling problems, maintaining systems, planning replacements and supporting the ductwork and controls that make them function.', items: ['Residential HVAC only', 'Sarasota and Manatee Counties and surrounding communities', 'Direct phone and email contact'] },
      { title: 'Florida licensed', body: 'The Florida Department of Business and Professional Regulation license for Authentic Air & Heat is CAC057830. The license is active and expires 08/31/2028.', items: ['Florida license CAC057830', 'Active; expiration 08/31/2028'] },
      { title: 'Clear conversations', body: 'Whether you are calling about a repair, a new system or maintenance, we will talk through the HVAC need and the next useful step. No pressure, just a direct conversation about your home.' },
    ],
  },
  '/policies': {
    title: 'Service, pricing & policies', kicker: 'Helpful details before you call',
    intro: 'We want service details to be straightforward. Call or email with questions about a particular home or system; the right answer can depend on the work involved.',
    description: 'Service, pricing, payment, discount and warranty information for Authentic Air & Heat.',
    sections: [
      { title: 'Emergency and same-day service', body: 'Emergency service is available 24 hours a day, 7 days a week. Same-day service may be available for qualifying work and depends on job conditions. Urgent requests are subject to emergency pricing. After-hours emergency rates depend on the time of day, day of week, and holidays.' },
      { title: 'Labor and estimates', body: 'Standard labor is $185 per hour, excluding after-hours emergencies. Free estimates are available within a 25-mile radius. Ask about any diagnostic or service charge before work begins.' },
      { title: 'Travel beyond 25 miles', body: 'A $35 fuel surcharge applies per workday to work outside the 25-mile radius and also applies to estimate visits beyond that radius. The surcharge is non-refundable, non-discountable, and non-waivable.' },
      { title: 'Payment and financing', body: 'A 3% surcharge applies to credit-card payments. Financing may be available through Wisetack for eligible jobs from $500 to $25,000. Pay-over-time through Klarna may be available on eligible invoices; a 4.99% fee is added to Klarna payments.' },
      { title: 'Housecall Pro approval & non-refundable 50% down payment', body: 'Signing or approving any estimate, job, work order, or invoice through Housecall Pro (HCP) creates a legally binding contract and holds the customer responsible for paying all agreed-upon amounts in full. The 50% down payment is strictly non-refundable after signing or approval.' },
      { title: 'Discounts', body: 'A 15% discount is available for eligible seniors, first responders, teachers, military members, veterans, and their eligible immediate family or next of kin. Discounts do not apply to the fuel surcharge, cannot be combined, and the military discount is limited to one use per family.' },
      { title: 'Warranty coverage', body: 'Manufacturer coverage follows the manufacturer’s terms. A 12-month labor warranty may apply to qualifying manufacturer-part replacements; full-system and condenser replacements are excluded. Please ask for written terms and confirm eligibility for the specific repair before relying on coverage.' },
      { title: 'Residential scope', body: 'Our work is residential HVAC. For questions about whether a system or project falls within that scope, please call before making plans.' },
    ],
  },
  '/contact': {
    title: 'Contact Authentic Air & Heat', kicker: 'A direct line to your local HVAC contractor',
    intro: 'Have a question about your air conditioner, heat pump or a residential HVAC project? Call or email. We do not use a contact form here.',
    description: 'Call or email Authentic Air & Heat, Inc. for residential HVAC in Sarasota and Manatee Counties.',
    sections: [
      { title: 'Call', body: `The quickest way to talk through a heating or cooling concern is by phone: ${phone}.`, items: ['Tap to call from your phone', 'Residential HVAC inquiries'] },
      { title: 'Email', body: `Prefer email? Write to ${email}. Please avoid sending sensitive personal information.` },
      { title: 'Where we work', body: 'Serving homeowners in Sarasota and Manatee Counties and surrounding communities.' },
    ],
  },
};

function Metadata({ path }: { path: string }) {
  const data = pageContent[path];
  const title = path === '/' ? 'Authentic Air & Heat, Inc. | Residential HVAC Since 1996' : `${data?.title ?? 'Page not found'} | Authentic Air & Heat, Inc.`;
  const description = path === '/' ? 'Residential air conditioning, heating, repair and installation for Sarasota and Manatee Counties. Serving homeowners since 1996. Call (941) 526-7783.' : data?.description ?? 'Authentic Air & Heat, Inc. residential HVAC services.';
  useEffect(() => {
    document.title = title;
    const setMeta = (selector: string, attr: string, value: string) => {
      let el = document.head.querySelector(selector) as HTMLMetaElement | null;
      if (!el) { el = document.createElement('meta'); document.head.appendChild(el); }
      el.setAttribute(attr, value);
    };
    setMeta('meta[name="description"]', 'content', description);
    setMeta('meta[property="og:title"]', 'content', title);
    setMeta('meta[property="og:description"]', 'content', description);
    setMeta('meta[name="twitter:title"]', 'content', title);
    setMeta('meta[name="twitter:description"]', 'content', description);
    setMeta('meta[property="og:url"]', 'content', `${window.location.origin}${path}`);
    setMeta('meta[name="twitter:card"]', 'content', 'summary');
    setMeta('meta[property="og:type"]', 'content', 'website');
    let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
    canonical.href = `${window.location.origin}${path}`;
  }, [description, path, title]);
  return null;
}

function Header({ path }: { path: string }) {
  const [open, setOpen] = useState(false);
  return <>
    <div className="topline"><div className="wrap flex items-center justify-between py-2"><span>Serving Sarasota & Manatee Counties and surrounding communities</span><a className="hide-mobile font-semibold" href={emailLink}>{email}</a></div></div>
    <header className="site-header"><div className="wrap flex h-[88px] items-center justify-between gap-6">
      <Link href="/" aria-label="Authentic Air & Heat home" className="flex shrink-0 items-center">
        <img src="/0_Authentic_Air_Transparent_-_Copy_1796456400693.png" alt="Authentic Air and Heat, Inc." width="260" height="78" className="h-[70px] w-[244px] object-contain object-left" />
      </Link>
      <nav className="header-nav flex items-center gap-5" aria-label="Main navigation">{pages.filter(p => p.href !== '/').map(p => <Link key={p.href} href={p.href} className={`nav-link ${path === p.href ? 'active' : ''}`}>{p.label}</Link>)}</nav>
      <a className="header-call pill pill-red shrink-0 max-[850px]:hidden" href={phoneLink}><Phone size={17}/><span>{phone}</span></a>
      <button className="mobile-menu border-0 bg-transparent p-2 text-[#193856]" aria-label={open ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
    </div>{open && <nav className="nav-pop" aria-label="Mobile navigation">{pages.map(p => <Link onClick={() => setOpen(false)} key={p.href} href={p.href} className="nav-link">{p.label}</Link>)}<a className="pill pill-red w-fit" href={phoneLink}><Phone size={16}/>Call {phone}</a></nav>}</header>
  </>;
}

function Footer() {
  return <footer className="footer"><div className="wrap"><div className="footer-grid">
    <div><img src="/0_Authentic_Air_Transparent_-_Copy_1796456400693.png" alt="Authentic Air and Heat, Inc." width="240" height="72" className="mb-5 h-[65px] w-[230px] object-contain object-left brightness-0 invert" /><p className="max-w-sm text-sm leading-7 text-[#d9dfdf]">Residential heating and cooling for homeowners in Sarasota and Manatee Counties and surrounding communities.</p><p className="mt-5 border-l-2 border-[#c94a3f] pl-3 text-sm font-semibold">Florida license CAC057830<br/><span className="font-normal text-[#d9dfdf]">Active · expires 08/31/2028</span></p></div>
    <div><h2 className="mb-4 text-xs font-bold uppercase tracking-[.16em] text-[#e4a193]">Explore</h2><div className="footer-links text-sm">{pages.map(p => <Link key={p.href} href={p.href}>{p.label}</Link>)}<a href="/terms/">Terms &amp; Conditions</a><a href="/payment-agreement/">Payment Agreement</a><a href="/privacy/">Privacy Policy</a></div></div>
    <div><h2 className="mb-4 text-xs font-bold uppercase tracking-[.16em] text-[#e4a193]">Reach us directly</h2><a className="mb-3 flex items-center gap-2 text-lg font-semibold" href={phoneLink}><Phone size={17}/>{phone}</a><a className="flex items-center gap-2 text-sm" href={emailLink}>{email}</a><p className="mt-5 text-sm text-[#d9dfdf]">Serving homeowners since 1996.</p></div>
  </div><div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#ffffff2c] pt-5 text-xs text-[#c5cfce]"><span>© {new Date().getFullYear()} Authentic Air &amp; Heat, Inc. · FL DBPR License #CAC057830 · Residential HVAC</span><span className="flex flex-wrap gap-4"><a href="/terms/" className="hover:underline">Terms &amp; Conditions</a><a href="/payment-agreement/" className="hover:underline">Payment Agreement</a><a href="/privacy/" className="hover:underline">Privacy Policy</a></span></div></div></footer>;
}

function Home() {
  return <>
    <section className="hero"><div className="wrap hero-grid">
      <div className="relative z-10 py-8"><div className="eyebrow mb-5">Sarasota & Manatee Counties · Since 1996</div><h1 className="serif max-w-[610px] text-[53px] leading-[1.14] tracking-[-.045em] text-[#193856]">Good comfort starts with a conversation.</h1><p className="mt-6 max-w-[520px] text-[17px] leading-8 text-[#485764]">Residential air conditioning and heating, from a local contractor you can reach directly. Tell us what is happening at home—we’ll talk through the next step.</p><div className="mt-8 flex flex-wrap items-center gap-3"><a href={phoneLink} className="pill pill-red"><Phone size={18}/>Call {phone}</a><Link href="/services/repair" className="pill border border-[#193856]/30 text-[#193856]">Explore AC repair <ArrowRight size={17}/></Link></div><div className="mt-8 trust-strip"><ShieldCheck size={22} className="text-[#b52d28]"/><span>Serving homeowners since 1996<br/>Florida licensed · CAC057830</span></div></div>
      <div className="hero-art relative overflow-hidden p-0" aria-label="Authentic Air and Heat, Inc. service truck"><img src="/KQ_Truck.jpg" alt="Authentic Air and Heat, Inc. residential HVAC service truck" className="h-full w-full min-h-[320px] object-cover object-center" /><div className="art-label">Authentic Air &amp; Heat, Inc. · Local Residential HVAC</div></div>
    </div></section>
    <section className="section-pad"><div className="wrap intro-grid"><div><div className="eyebrow mb-4">Straightforward help for home comfort</div><h2 className="section-title">The right service begins with listening.</h2></div><div><p className="max-w-2xl text-[17px] leading-8 text-[#485764]">A system that will not cool, a new installation to plan, or an airflow problem that keeps coming back—each home has its own details. We focus on residential HVAC and explain the work in practical terms.</p><div className="service-row mt-8">
      {[['01','AC repair & water issues','/services/repair'],['02','Installation & replacement','/services/installation'],['03','Maintenance & heating','/services/maintenance-heating'],['04','Ductwork & indoor air','/services/ductwork-and-air']].map(([n,t,h])=><Link href={h} key={n} className="service-item group"><span className="service-num">{n}</span><span className="flex-1"><strong className="block text-[16px] text-[#193856]">{t}</strong><span className="mt-2 inline-flex items-center gap-2 text-sm text-[#9e2925]">Explore service <ArrowRight size={15} className="transition-transform group-hover:translate-x-1"/></span></span></Link>)}
    </div></div></div></section>
    <section className="panel-blue section-pad"><div className="wrap feature-grid"><div><div className="eyebrow mb-4 text-[#e79b8e]">A local business, here since 1996</div><h2 className="section-title">Call the people doing the work.</h2><p className="mt-5 max-w-xl text-[16px] leading-8 text-[#e2e6e3]">Authentic Air &amp; Heat has served homeowners in Sarasota and Manatee Counties and surrounding communities since 1996. Reach out directly by phone or email.</p><Link href="/about" className="mt-7 inline-flex items-center gap-2 font-semibold text-[#efb1a5]">More about the company <ArrowRight size={17}/></Link></div><div className="feature-note"><div className="eyebrow mb-3 text-[#e79b8e]">Florida licensed</div><div className="serif text-4xl">CAC057830</div><p className="mt-3 mb-0">Active Florida contractor license<br/>Expires 08/31/2028</p><a href="https://www.myfloridalicense.com/" target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#efb1a5]">Florida DBPR <ArrowRight size={15}/></a></div></div></section>
    <section className="section-pad"><div className="wrap callout flex items-center justify-between gap-8 border-b border-[#d7cfbf] pb-12"><div><div className="eyebrow mb-4">A simple next step</div><h2 className="section-title">Let’s talk about your home’s system.</h2><p className="mt-4 text-[#485764]">No booking form. Call or email us directly.</p></div><div className="flex flex-wrap gap-3"><a href={phoneLink} className="pill pill-red"><Phone size={18}/>Call {phone}</a><a href={emailLink} className="pill pill-blue">Email us <ArrowRight size={17}/></a></div></div></section>
  </>;
}

function ServicePage({ path }: { path: string }) {
  const data = pageContent[path];
  if (!data) return <NotFound/>;
  return <><section className="page-hero"><div className="wrap"><div className="eyebrow mb-4">{data.kicker}</div><h1 className="serif max-w-3xl text-[clamp(38px,5vw,57px)] leading-[1.14] tracking-[-.04em] text-[#193856]">{data.title}</h1><p className="mt-5 max-w-3xl text-[17px] leading-8 text-[#485764]">{data.intro}</p></div></section>
    <div className="wrap content-layout"><article className="copy">{path === '/about' && <figure className="mb-8 overflow-hidden rounded-xl border border-[#d3cbbc] bg-white"><img src="/KQ_Truck.jpg" alt="Authentic Air and Heat, Inc. service truck" className="w-full max-h-[420px] object-cover object-center" /><figcaption className="px-4 py-3 text-xs text-[#52606b]">Authentic Air &amp; Heat, Inc. — Serving local homeowners since 1996.</figcaption></figure>}{data.sections.map(s=><section key={s.title}><h2>{s.title}</h2><p>{s.body}</p>{s.items && <ul>{s.items.map(i=><li key={i}>{i}</li>)}</ul>}</section>)}{path === '/policies' && <section><h2>Full legal agreements</h2><p>Before approving an estimate, job, or invoice in Housecall Pro (HCP), please review our complete agreements:</p><div className="mt-4 flex flex-wrap gap-3"><a href="/terms/" className="pill border border-[#193856]/30 text-[#193856]">Terms &amp; Conditions</a><a href="/payment-agreement/" className="pill border border-[#193856]/30 text-[#193856]">Payment &amp; Financing Agreement</a><a href="/privacy/" className="pill border border-[#193856]/30 text-[#193856]">Privacy Policy</a></div></section>}</article><aside className="side-card">{(path === '/about' || path === '/contact') && <img src="/KQ_Headshot.jpg" alt="Authentic Air and Heat, Inc." className="mb-4 h-20 w-20 rounded-full object-cover object-top border-2 border-[#193856]/20" />}<div className="eyebrow mb-3">Authentic Air &amp; Heat, Inc.</div><h3>Talk it through with us.</h3><p className="text-sm leading-6 text-[#485764]">Serving homeowners since 1996. Residential HVAC in Sarasota and Manatee Counties and surrounding communities.</p><a href={phoneLink} className="pill pill-red mt-3 w-full justify-center"><Phone size={17}/>{phone}</a><a href={emailLink} className="mt-4 block break-all text-center text-sm font-semibold text-[#193856] underline underline-offset-4">{email}</a><div className="mt-5 border-t border-[#d3cbbc] pt-4 text-xs text-[#52606b]">Florida license CAC057830<br/>Active · expires 08/31/2028</div></aside></div>
    <section className="panel-blue py-10"><div className="wrap flex flex-wrap items-center justify-between gap-5"><div><div className="serif text-2xl">Have a question about your system?</div><p className="mt-2 text-sm text-[#e2e6e3]">Call directly. We’re happy to talk through the HVAC concern.</p></div><a className="pill bg-[#f5eee0] text-[#193856]" href={phoneLink}><Phone size={17}/>{phone}</a></div></section>
  </>;
}

function ChatAssistant() {
  const [open,setOpen]=useState(false);
  const [messages,setMessages]=useState<{role:'user'|'assistant';content:string}[]>([{role:'assistant',content:'Hello. I can help you find information about our residential HVAC services. For specific advice about your system, call us directly.'}]);
  const [value,setValue]=useState('');
  const [busy,setBusy]=useState(false);
  const [failed,setFailed]=useState(false);
  const endRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{endRef.current?.scrollIntoView({behavior:'smooth'});},[messages,open]);
  async function send(e:FormEvent){e.preventDefault();const text=value.trim();if(!text||busy)return;const next=[...messages,{role:'user' as const,content:text}];setMessages(next);setValue('');setBusy(true);setFailed(false);
    try{const res=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:next.slice(-8)})});if(!res.ok)throw new Error('Chat unavailable');const data=await res.json() as {reply?:string};if(!data.reply)throw new Error('No reply');setMessages([...next,{role:'assistant',content:data.reply}]);}
    catch{setFailed(true);setMessages([...next,{role:'assistant',content:`I’m sorry, the chat assistant isn’t available right now. Please call ${phone} and we’ll help directly.`}]);}
    finally{setBusy(false);}
  }
  return <>
    {open&&<section className="chat-window" aria-label="Chat assistant"><div className="chat-header"><div className="flex items-center gap-3"><img src="/KQ_Headshot.jpg" alt="Authentic Air and Heat, Inc. Assistant" className="h-10 w-10 shrink-0 rounded-full object-cover object-top border-2 border-white/40" /><div><div className="font-semibold">A little help, right here</div><div className="text-xs text-[#dbe4e4]">General service information</div></div></div><button aria-label="Close chat" className="border-0 bg-transparent text-white" onClick={()=>setOpen(false)}><X size={20}/></button></div>
      <div className="chat-messages" role="log" aria-live="polite">{messages.map((m,i)=><div className={`chat-bubble ${m.role}`} key={`${i}-${m.role}`}>{m.content}{failed&&i===messages.length-1&&<a href={phoneLink} className="mt-2 block font-bold underline">Call {phone}</a>}</div>)}{busy&&<div className="chat-bubble" aria-label="Assistant is responding"><span className="animate-pulse">Writing a reply…</span></div>}<div ref={endRef}/></div>
      <form className="chat-form" onSubmit={send}><label className="sr-only" htmlFor="chat-message">Ask a general service question</label><input id="chat-message" value={value} onChange={e=>setValue(e.target.value)} placeholder="Ask a general question" autoComplete="off"/><button aria-label="Send message" disabled={!value.trim()||busy}><Send size={18}/></button></form><div className="px-3 pb-3 text-center text-[11px] text-[#52606b]">Not a licensed technician. Please don’t share personal contact details.</div>
    </section>}
    <button className="chat-launch pill pill-blue" aria-label={open?'Close chat assistant':'Open chat assistant'} aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X size={19}/>:<img src="/KQ_Headshot.jpg" alt="" className="h-7 w-7 rounded-full object-cover object-top border border-white/50" />}<span>{open?'Close':'Ask a question'}</span></button>
  </>;
}

function Site() {
  const [path] = useLocation();
  const canonicalPath=useMemo(()=>path.replace(/\/$/,'')||'/',[path]);
  return <><Metadata path={canonicalPath}/><Header path={canonicalPath}/><main>{canonicalPath==='/'?<Home/>:<ServicePage path={canonicalPath}/>}</main><Footer/><a className="mobile-call" href={phoneLink}><Phone size={18}/>Call Authentic Air &amp; Heat · {phone}</a><ChatAssistant/></>;
}
function Router() { return <ErrorBoundary><Switch><Route path="/" component={Site}/><Route path="/services/repair" component={Site}/><Route path="/services/installation" component={Site}/><Route path="/services/maintenance-heating" component={Site}/><Route path="/services/ductwork-and-air" component={Site}/><Route path="/about" component={Site}/><Route path="/policies" component={Site}/><Route path="/contact" component={Site}/><Route component={NotFound}/></Switch></ErrorBoundary>; }
function App() { return <QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/,'')}><Router/></WouterRouter><Toaster/></TooltipProvider></QueryClientProvider>; }
export default App;
