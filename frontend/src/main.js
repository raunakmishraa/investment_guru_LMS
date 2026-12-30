import { createClient } from "@supabase/supabase-js";
import "./style.css";

const env = import.meta.env;
const supabaseUrl = env.VITE_SUPABASE_URL?.trim();
const anonKey = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() || env.VITE_SUPABASE_ANON_KEY?.trim();
const workerUrl = (env.VITE_VIDEO_WORKER_URL || "http://localhost:8787").replace(/\/$/, "");
const $ = (selector, root = document) => root.querySelector(selector);
const app = $("#app");
let session = null;
let profile = null;
let currentCourse = null;
let currentLesson = null;
let coursesCache = [];

if (!supabaseUrl || !anonKey) {
  app.innerHTML = '<main class="setup"><h1>Connect your Supabase project</h1><p>The academy configuration is incomplete. Please contact the administrator.</p><p>For deployment, configure the public Supabase URL and publishable/anon key in the build environment and rebuild.</p></main>';
  throw new Error("Missing Supabase frontend environment variables");
}
const supabase = createClient(supabaseUrl, anonKey);

const esc = (value = "") => String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const coursePrice = c => c.availability_status==="coming_soon"?"Coming soon":c.slug==="ig-basic-to-advance"?`${money(8000)} Physical / ${money(6000)} Online`:c.is_free?"Free":money(c.price);
const money = value => new Intl.NumberFormat("en-NP", { style:"currency", currency:"NPR", maximumFractionDigits:0 }).format(Number(value || 0));
const notice = (message, type = "info") => {
  const el = $("#toast");
  if (!el) return;
  el.textContent = message; el.className = "toast show " + type;
  clearTimeout(notice.timer); notice.timer = setTimeout(() => el.className = "toast", 4200);
};
const bankDetails = () => `
  <div class="bank-card"><small>PAYMENT DETAILS</small><strong>${esc(env.VITE_PAYMENT_BANK_NAME || "Contact the academy")}</strong>
  <span>Account name: ${esc(env.VITE_PAYMENT_ACCOUNT_NAME || "Investment Guru")}</span>
  <span>Account number: ${esc(env.VITE_PAYMENT_ACCOUNT_NUMBER || "Ask the administrator")}</span>
  <p>Transfer the course fee and upload your payment receipt. An administrator will verify it before enrolment is activated.</p></div>`;

function userInitials() {
 const name=(profile?.full_name||session?.user?.user_metadata?.full_name||"").trim();
 if(name){const parts=name.split(/\s+/);return ((parts[0]?.[0]||"")+(parts.length>1?parts[parts.length-1]?.[0]:"")).toUpperCase()||"IG";}
 return (session?.user?.email||"IG").slice(0,1).toUpperCase();
}

function shell(content, active = "home") {
 const site="https://www.investmentguru.com.np", logged=!!session;
 app.innerHTML=`
 <header class="site-header" id="header"><div class="container nav-wrap">
  <a href="#" class="brand" data-nav="home" aria-label="Investment Guru Academy"><img src="/assets/investment-guru-logo.jpg" alt="Investment Guru logo"></a>
  <button class="menu-toggle" id="mobile-menu" aria-label="Open menu" aria-expanded="false"><span></span><span></span><span></span></button>
  <nav class="main-nav" id="main-nav">
   <a href="#" data-nav="home" class="${active==="home"?"active":""}">Home</a><a href="#" data-nav="courses" class="${active==="courses"?"active":""}">Trainings</a>
   <a href="${site}/about.html" target="_blank" rel="noopener">About</a><a href="${site}/#services" target="_blank" rel="noopener">Services</a><a href="${site}/contact.html" target="_blank" rel="noopener">Contact</a>
   ${profile?.role==="admin"?'<a href="#" data-nav="admin">Admin</a>':""}
  </nav>
  <div class="top-actions">${logged?'<div class="profile-menu-wrap"><button class="profile-menu-trigger" id="profile-menu-trigger" type="button" aria-label="Open account menu" aria-haspopup="true" aria-expanded="false">'+esc(userInitials())+'<span class="profile-menu-caret">▾</span></button><div class="profile-dropdown" id="profile-dropdown" hidden><div class="profile-dropdown-heading"><strong>'+esc(profile?.full_name||"Student")+'</strong><small>'+esc(session.user.email||"")+'</small></div><a href="#" data-nav="dashboard">My learning</a><a href="#" data-nav="profile" class="'+(active==="profile"?"active":"")+'">My profile</a>'+(profile?.role==="admin"?'<a href="#" data-nav="admin">Admin workspace</a>':"")+'<button type="button" id="logout">Sign out</button></div></div>':'<a class="nav-cta" href="'+site+'/consultation.html" target="_blank" rel="noopener">Free Consultation <span>↗</span></a><button class="btn btn-primary btn-sm" data-nav="login">Sign in</button>'}</div>
 </div></header><main>${content}</main>
 <footer class="site-footer"><div class="container footer-top">
  <div class="footer-brand"><a href="#" data-nav="home"><img src="/assets/investment-guru-logo.jpg" alt="Investment Guru logo"></a><p>Because every investor needs a guru.</p></div>
  <div><h4>Company</h4><a href="#" data-nav="courses">Trainings</a><a href="${site}/about.html" target="_blank" rel="noopener">About Us</a><a href="${site}/consultation.html" target="_blank" rel="noopener">Schedule a Call</a><a href="#" data-nav="courses">Explore Courses</a><a href="${site}/contact.html" target="_blank" rel="noopener">Contact Us</a></div>
  <div><h4>Services</h4><a href="${site}/#services" target="_blank" rel="noopener">Market Analysis</a><a href="#" data-nav="courses">Training</a><a href="${site}/consultation.html" target="_blank" rel="noopener">Consultations</a><a href="${site}/#services" target="_blank" rel="noopener">Strategy Planning</a></div>
  <div><h4>Contact</h4><a href="tel:+97715313800">01-5313800</a><a href="tel:+9779767473560">9767473560</a><a href="mailto:investmentguru.np@gmail.com">investmentguru.np@gmail.com</a><p>Kathmandu, Nepal</p></div>
 </div><div class="container footer-bottom"><span>© ${new Date().getFullYear()} Investment Guru. All rights reserved.</span><span>Investing involves risk. Make informed decisions.</span></div></footer><div id="toast" class="toast" role="status"></div>`;
 app.querySelectorAll("[data-nav]").forEach(el=>el.addEventListener("click",e=>{e.preventDefault();$("#profile-dropdown")?.setAttribute("hidden","");$("#profile-menu-trigger")?.setAttribute("aria-expanded","false");navigate(el.dataset.nav);$("#main-nav")?.classList.remove("nav-open");$("#mobile-menu")?.setAttribute("aria-expanded","false");}));
 const profileTrigger=$("#profile-menu-trigger"),profileDropdown=$("#profile-dropdown");
 profileTrigger?.addEventListener("click",()=>{const opening=profileDropdown.hidden;profileDropdown.hidden=!opening;profileTrigger.setAttribute("aria-expanded",String(opening));});
 document.addEventListener("click",e=>{if(profileDropdown&&!e.target.closest(".profile-menu-wrap")){profileDropdown.hidden=true;profileTrigger?.setAttribute("aria-expanded","false");}});
 profileTrigger?.addEventListener("keydown",e=>{if(e.key==="Escape"){profileDropdown.hidden=true;profileTrigger.setAttribute("aria-expanded","false");}});
 $("#logout")?.addEventListener("click",async()=>{await supabase.auth.signOut();session=null;profile=null;navigate("home");});
 $("#mobile-menu")?.addEventListener("click",()=>{const nav=$("#main-nav"),open=nav?.classList.toggle("nav-open");$("#mobile-menu")?.setAttribute("aria-expanded",String(!!open));});
}

async function refreshSession() {
  const { data } = await supabase.auth.getSession();
  session = data.session;
  profile = null;
  if (session) {
    const { data: p } = await supabase.from("profiles").select("id,full_name,phone_number,avatar_url,role").eq("id", session.user.id).maybeSingle();
    profile = p;
  }
}
async function navigate(page = "home", id = null) {
  if (page === "dashboard" || page === "admin" || page === "lesson" || page === "profile") {
    await refreshSession();
    if (!session) return authPage("login");
  }
  if (page === "admin" && profile?.role !== "admin") return navigate("dashboard");
  if (page === "home") return homePage();
  if (page === "courses") return coursesPage();
  if (page === "login" || page === "signup") return authPage(page);
  if (page === "dashboard") return dashboardPage();
  if (page === "profile") return profilePage();
  if (page === "admin") return adminPage();
  if (page === "course") return coursePage(id);
  if (page === "lesson") return lessonPage(id);
}

async function homePage() {
  const { data } = await supabase.from("courses").select("id,title,slug,description,thumbnail_url,price,is_free,course_number,tag,level,duration,delivery_modes,featured,availability_status,currency_code").eq("status","published").neq("slug","basic-to-advance-online").order("featured",{ascending:false}).order("created_at",{ascending:false}).limit(3);
  coursesCache = data || [];
  shell(`
    <section class="hero"><div class="container hero-grid"><div><span class="eyebrow"><i></i> INVESTMENT GURU ACADEMY</span><h1>Build wealth with <em>knowledge.</em></h1><p class="hero-copy">Practical investing education, structured learning paths and expert-led lessons to help you make more informed financial decisions.</p><div class="hero-actions"><button class="btn btn-primary" data-nav="courses">Explore courses <b>↗</b></button><button class="btn btn-quiet" data-nav="${session?"dashboard":"signup"}">${session?"Go to my learning":"Create free account"} <span>→</span></button></div><div class="hero-proof"><span class="proof-dot">✓</span> Learn at your own pace <span class="proof-sep">·</span> Secure student access</div></div>
    <div class="hero-art"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="market-card"><div class="market-top"><span>YOUR FINANCIAL JOURNEY</span><b>↗</b></div><div class="market-number">01 <small>/ LEARN</small></div><div class="market-line"><i></i></div><div class="market-bottom"><span>Knowledge compounds.</span><span class="green-text">Start today ↗</span></div></div><div class="floating-note"><span>✳</span><div><b>Learn. Apply. Grow.</b><small>One lesson at a time</small></div></div><div class="hero-stamp">INVEST<br>IN YOU</div></div></div></section>
    <section class="section container"><div class="section-head"><div><span class="eyebrow">CURATED LEARNING</span><h2>Featured courses</h2></div><button class="text-link" data-nav="courses">View all courses ↗</button></div><div id="featured" class="course-grid">${courseCards(coursesCache)}</div></section>
    <section class="statement"><div class="container statement-inner"><span class="eyebrow">THE INVESTMENT GURU APPROACH</span><h2>Financial confidence isn't a shortcut.<br><em>It's a skill you build.</em></h2><p>Learn the fundamentals, understand the markets and build a repeatable process — with lessons you can revisit whenever you need them.</p></div></section>
    <section class="section container steps"><div class="section-head"><div><span class="eyebrow">SIMPLE BY DESIGN</span><h2>Your learning journey</h2></div></div><div class="step-grid"><article><b>01</b><h3>Choose a course</h3><p>Explore online and classroom learning options.</p></article><article><b>02</b><h3>Complete enrolment</h3><p>Submit your payment details and receipt for verification.</p></article><article><b>03</b><h3>Learn and progress</h3><p>Access your lessons and track your learning.</p></article></div></section>
  `, "home");
}
function courseCards(items) {
  if (!items?.length) return '<div class="empty-state">New courses are being prepared. Please check back soon.</div>';
  return items.map((c,i)=>`<article class="course-card">
    <div class="course-cover cover-${i%3} ${c.thumbnail_url?"has-thumb":""}">
      ${c.thumbnail_url ? `<img class="course-thumb" src="${esc(c.thumbnail_url)}" alt="">` : ""}
      <span>INVESTMENT GURU ACADEMY</span><b>${esc(c.course_number || String(i+1).padStart(2,"0"))}</b><div class="cover-orbit"></div>
    </div>
    <div class="course-info">
      <div class="course-meta"><span>${esc(c.tag || c.level || "ACADEMY COURSE")}</span><b>${coursePrice(c)}</b></div>
      <h3>${esc(c.title)}</h3><p>${esc(c.description || "A structured learning experience designed to build practical investing knowledge.")}</p>
      <div class="course-submeta">${c.duration?`<span>◷ ${esc(c.duration)}</span>`:""}${(c.delivery_modes||[]).map(mode=>`<span>${mode==="classroom"?"Physical":"Online"}</span>`).join("")}</div>
      <button class="text-link" data-course="${c.id}">${c.availability_status==="coming_soon"?"View course":"Explore course"} ↗</button>
    </div></article>`).join("");
}

async function coursesPage() {
  const { data, error } = await supabase.from("courses")
    .select("id,title,slug,description,thumbnail_url,price,is_free,course_number,tag,level,duration,delivery_modes,featured,availability_status,currency_code")
    .eq("status","published").neq("slug","basic-to-advance-online").order("featured",{ascending:false}).order("created_at",{ascending:false});
  coursesCache = data || [];
  shell(`<section class="page-hero"><div class="container"><span class="eyebrow">INVESTMENT GURU ACADEMY</span><h1>Learn the market.<br><em>Build your edge.</em></h1><p>From foundational knowledge to advanced strategies, choose the training program that fits your journey. Available online and in the classroom.</p></div></section><section class="section container"><div class="section-head"><div><span class="eyebrow">THE COURSE CATALOGUE</span><h2>Explore our trainings</h2></div><span class="muted">Fees displayed in NPR</span></div><div class="course-grid">${error?'<div class="empty-state">Unable to load courses. Check your Supabase setup and RLS policies.</div>':courseCards(coursesCache)}</div></section>`,"courses");
  app.querySelectorAll("[data-course]").forEach(el=>el.addEventListener("click",()=>navigate("course",el.dataset.course)));
}

async function coursePage(id) {
  const { data:c, error } = await supabase.from("courses").select("*").eq("id",id).single();
  if (error || !c) return navigate("courses");
  const { data:mods } = await supabase.from("course_modules").select("id,title,description,sort_order,lessons(id,title,description,duration_seconds,is_preview,sort_order,published)").eq("course_id",id).order("sort_order");
  const enrolled = session ? await hasEnrollment(id) : false;
  const features = Array.isArray(c.features) ? c.features : [];
  const keyFeatures = Array.isArray(c.key_features) ? c.key_features : [];
  const deliveryModes = Array.isArray(c.delivery_modes) ? c.delivery_modes : ["online","classroom"];
  const comingSoon = c.availability_status === "coming_soon";
  const modeLabels = deliveryModes.map(mode=>mode==="classroom"?"Physical":"Online");
  shell(`<section class="page-hero"><div class="container"><a class="back-link" href="#" data-nav="courses">← All courses</a><span class="eyebrow">${esc(c.course_number || "INVESTMENT GURU ACADEMY")} · ${esc(c.tag || c.level || "TRAINING")}</span><h1>${esc(c.title)}</h1><p>${esc(c.description||"Build your knowledge with a guided course from Investment Guru Academy.")}</p><div class="hero-actions"><span class="price-large">${coursePrice(c)}</span>${c.duration?`<span class="pill success">${esc(c.duration)}</span>`:""}${enrolled?'<span class="pill success">You are enrolled</span>':(comingSoon?'<span class="pill pending">Coming soon</span>':`<button class="btn btn-primary" id="enrol">Request enrollment ↗</button>`)}</div><div class="mode-chips">${modeLabels.map(label=>`<span>${label}</span>`).join("")}</div></div></section>
  <section class="section container detail-layout"><div>
    <h2>About this training</h2><p class="detail-copy">${esc(c.full_description || c.description || "A practical, structured course with lessons designed to build your confidence.")}</p>
    <h2>What you'll learn</h2>${features.length?`<ul class="learning-list">${features.map(item=>`<li>${esc(item)}</li>`).join("")}</ul>`:'<p class="muted">Learning outcomes will be announced soon.</p>'}
    ${keyFeatures.length?`<h2>Key features</h2><div class="mode-chips">${keyFeatures.map(item=>`<span>${esc(item)}</span>`).join("")}</div>`:""}
    <h2 class="curriculum-title">Course curriculum</h2><div class="curriculum">${(mods||[]).map(m=>`<div class="module"><div class="module-head"><b>${esc(m.title)}</b><small>${(m.lessons||[]).length} lessons</small></div>${(m.lessons||[]).sort((a,b)=>a.sort_order-b.sort_order).map(l=>`<button class="lesson-row lesson-open" data-lesson="${l.id}" ${(!enrolled && !l.is_preview)?"disabled":""}><span>▶</span><span>${esc(l.title)}</span><small>${l.is_preview?"Preview":(enrolled?"Open lesson":"Locked")}</small></button>`).join("")}</div>`).join("")||'<p class="muted">Course lessons will be added by the academy team.</p>'}</div>
  </div><aside class="enrol-card"><span class="eyebrow">START LEARNING</span><h3>${esc(c.title)}</h3><div class="price-large">${coursePrice(c)}</div><p>${c.slug==="basic-to-advance-online"?"Online video course. Add your phone number before proceeding to payment.":"Complete the enrollment form on the main Investment Guru website."}</p>${enrolled?'<button class="btn btn-primary full" data-nav="dashboard">Open my learning</button>':(comingSoon?'<button class="btn btn-outline full" disabled>Coming soon</button>':`<button class="btn btn-primary full" id="enrol-aside">${c.is_free?"Enrol in free course":"Request enrolment"}</button>`)}</aside></section>`,"courses");
  app.querySelectorAll("[data-lesson]").forEach(el=>el.onclick=()=>navigate("lesson",el.dataset.lesson));
  const action=async()=>{if(c.slug==="ig-basic-to-advance"){const {data:online,error}=await supabase.from("courses").select("*").eq("slug","basic-to-advance-online").single();if(error||!online)return notice("Online offering is not available yet."); if(!session){sessionStorage.setItem("ig-pending-course",online.id);return authPage("login");} if(!profile?.phone_number){sessionStorage.setItem("ig-pending-course",online.id);notice("Add your phone number before enrolling.");return navigate("profile");}return enrolmentDialog(online);}const site="https://www.investmentguru.com.np";if(c.slug!=="basic-to-advance-online") {const publicId=c.slug==="advance-smart-money-concept-ict"?"smc-ict":c.slug;window.location.href=site+"/enrollment.html?course="+encodeURIComponent(publicId)+"&mode="+encodeURIComponent(c.slug==="ig-basic-share-market"?"Online":"Physical");return;} if(!session){sessionStorage.setItem("ig-pending-course",c.id);return authPage("login");} if(!profile?.phone_number){sessionStorage.setItem("ig-pending-course",c.id);notice("Add your phone number before enrolling.");return navigate("profile");} enrolmentDialog(c);};
  $("#enrol")?.addEventListener("click",action); $("#enrol-aside")?.addEventListener("click",action);
  if(c.slug==="ig-basic-to-advance"){
    for(const target of [$("#enrol"),$("#enrol-aside")]){if(!target)continue;target.textContent="Enroll Online";const physical=document.createElement("button");physical.className="btn btn-outline";physical.textContent="Enroll Physical";physical.onclick=()=>{window.location.href="https://www.investmentguru.com.np/enrollment.html?course=ig-basic-to-advance&mode=Physical";};target.insertAdjacentElement("afterend",physical);}
  }
}

async function hasEnrollment(courseId) {
  const { data } = await supabase.from("enrollments").select("id").eq("course_id",courseId).eq("user_id",session.user.id).in("status",["active","completed"]).maybeSingle();
  return !!data;
}
function enrolmentDialog(course) {
  if(course.slug!=="basic-to-advance-online")return;
  const modes = ["online"];
  const modeOptions = modes.map(mode=>`<option value="${esc(mode)}">${mode==="classroom"?"Physical classroom":"Online learning"}</option>`).join("");
  const modal=document.createElement("div"); modal.className="modal-backdrop";
  modal.innerHTML=`<div class="modal"><button class="modal-close" aria-label="Close">×</button><span class="eyebrow">COURSE ENROLMENT</span><h2>Choose your learning format</h2><p>${esc(course.title)}</p>
    <label class="field">Preferred format<select id="delivery-mode">${modeOptions}</select></label>
    ${course.is_free?'<p>This is a free course. Submit your request to be enrolled.</p>':bankDetails()+`<p class="muted">Course fee: <strong>${money(course.price)}</strong> · Online video course</p><label class="field">Payment reference (optional)<input id="payment-ref" placeholder="Transaction ID / reference"></label><label class="field">Upload payment receipt<input id="payment-file" type="file" accept="image/*,.pdf" required></label>`}
    <button class="btn btn-primary full" id="submit-enrolment">Submit request</button><small class="muted">For physical classroom training, the academy will share the class date, venue and contact details after verification. Requests remain pending until reviewed.</small></div>`;
  app.append(modal); $(".modal-close",modal).onclick=()=>modal.remove(); modal.addEventListener("click",e=>{if(e.target===modal)modal.remove();});
  $("#submit-enrolment",modal).onclick=async()=>{
    const button=$("#submit-enrolment",modal); button.disabled=true; button.textContent="Submitting…";
    try {
      const deliveryMode=$("#delivery-mode",modal).value;
      let proofPath=null, reference=$("#payment-ref",modal)?.value.trim()||null;
      if(!course.is_free) {
        const file=$("#payment-file",modal)?.files?.[0]; if(!file) throw new Error("Please upload your payment receipt.");
        if(file.size>8*1024*1024) throw new Error("Receipt must be smaller than 8 MB.");
        const ext=(file.name.split(".").pop()||"bin").toLowerCase();
        proofPath=`${session.user.id}/${crypto.randomUUID()}.${ext}`;
        const upload=await supabase.storage.from("payment-proofs").upload(proofPath,file,{upsert:false,contentType:file.type||"application/octet-stream"});
        if(upload.error) throw upload.error;
      }
      if(course.is_free) {
        const {error:enrolError}=await supabase.from("enrollments").upsert({user_id:session.user.id,course_id:course.id,status:"active",delivery_mode:deliveryMode},{onConflict:"user_id,course_id"});
        if(enrolError) throw enrolError;
      } else {
        const {error}=await supabase.from("payment_submissions").insert({user_id:session.user.id,course_id:course.id,amount:course.price,payment_reference:reference,proof_path:proofPath,delivery_mode:deliveryMode,status:"pending"});
        if(error) throw error;
      }
      modal.remove(); notice(course.is_free?"You are enrolled!":"Request submitted. The team will verify your payment."); navigate("dashboard");
    } catch(e) { notice(e.message||"Unable to submit request.","error"); button.disabled=false; button.textContent="Submit request"; }
  };
}

async function authPage(mode) {
  shell(`<section class="auth-wrap"><div class="auth-aside"><span class="eyebrow">INVEST IN YOURSELF</span><h1>Knowledge is the first step to wealth.</h1><p>Sign in to continue your learning journey with Investment Guru Academy.</p><div class="auth-quote">“The best investment you can make is in yourself.”</div></div><div class="auth-panel"><span class="eyebrow">${mode==="signup"?"CREATE YOUR ACCOUNT":"WELCOME BACK"}</span><h2>${mode==="signup"?"Start learning today.":"Sign in to your account."}</h2><button class="btn btn-outline full" id="google-signin" type="button">Continue with Google</button><p class="auth-switch">or use your email</p><form id="auth-form"><label class="field">Full name<input id="full-name" ${mode==="signup"?"required":"hidden"} placeholder="Your name" autocomplete="name"></label>${mode==="signup"?'<label class="field">Phone number<input id="phone-number" type="tel" required minlength="7" maxlength="20" pattern="[0-9+() .-]{7,20}" placeholder="+977 98XXXXXXXX" autocomplete="tel"><small class="muted">Required for account contact. Phone verification is not required.</small></label>':""}<label class="field">Email address<input id="email" type="email" required placeholder="you@example.com" autocomplete="email"></label><label class="field">Password<input id="password" type="password" required minlength="8" placeholder="At least 8 characters" autocomplete="${mode==="signup"?"new-password":"current-password"}"></label><button class="btn btn-primary full" type="submit">${mode==="signup"?"Create account":"Sign in"} ↗</button></form><p class="auth-switch">${mode==="signup"?'Already have an account? <a href="#" id="switch-auth">Sign in</a>':'New to Investment Guru? <a href="#" id="switch-auth">Create an account</a>'}</p><a href="#" id="forgot" class="muted small-link">Forgot password?</a></div></section>`,mode);
  $("#google-signin").onclick=async e=>{const button=e.currentTarget;button.disabled=true;button.textContent="Opening Google…";try{sessionStorage.setItem("ig-google-return","1");const {error}=await supabase.auth.signInWithOAuth({provider:"google",options:{redirectTo:window.location.origin+"/"}});if(error)throw error;}catch(error){sessionStorage.removeItem("ig-google-return");notice(error.message||"Google sign-in failed.","error");button.disabled=false;button.textContent="Continue with Google";}};
  $("#switch-auth").onclick=e=>{e.preventDefault();authPage(mode==="signup"?"login":"signup");};
  $("#forgot").onclick=async e=>{e.preventDefault();const email=$("#email").value;if(!email)return notice("Enter your email address first.","error");const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:location.origin});notice(error?.message||"Password reset email sent.");};
  $("#auth-form").onsubmit=async e=>{
    e.preventDefault();const button=$("button[type=submit]",e.currentTarget);button.disabled=true;button.textContent="Please wait…";
    const email=$("#email").value.trim(),password=$("#password").value;
    let result;
    if(mode==="signup") result=await supabase.auth.signUp({email,password,options:{data:{full_name:$("#full-name").value.trim(),phone_number:$("#phone-number").value.trim()}}});
    else result=await supabase.auth.signInWithPassword({email,password});
    if(result.error){notice(result.error.message,"error");button.disabled=false;button.textContent=mode==="signup"?"Create account":"Sign in";return;}
    if(mode==="signup"&&!result.data.session){notice("Account created. Check your email to verify, then sign in.");return navigate("login");}
    await refreshSession();notice(mode==="signup"?"Welcome to the academy!":"Signed in successfully.");if(sessionStorage.getItem("ig-pending-slug")){location.replace(location.pathname+"?course=basic-to-advance-online");return;}const pending=sessionStorage.getItem("ig-pending-course");if(pending){sessionStorage.removeItem("ig-pending-course");return navigate("course",pending);}navigate("dashboard");
  };
}
async function validateAvatar(url){
 return new Promise((resolve,reject)=>{const img=new Image();let timer=setTimeout(()=>{img.src="";reject(new Error("Image check timed out. Use a publicly accessible image URL."));},10000);img.referrerPolicy="no-referrer";img.onload=()=>{clearTimeout(timer);img.naturalWidth?resolve():reject(new Error("URL is not an image."));};img.onerror=()=>{clearTimeout(timer);reject(new Error("Image could not be loaded. Use a publicly accessible direct image URL."));};img.src=url;});
}
async function profilePage(){
 await refreshSession();
 const fullName=profile?.full_name||session.user.user_metadata?.full_name||"",avatar=profile?.avatar_url||"",phoneNumber=profile?.phone_number||session.user.user_metadata?.phone_number||"";
 const initials=userInitials();
 shell(`
 <section class="page-hero compact profile-hero"><div class="container"><span class="eyebrow">YOUR ACCOUNT</span><h1>Profile settings.</h1><p>Keep your personal details up to date throughout your learning journey.</p></div></section>
 <section class="section container profile-layout"><aside class="profile-summary"><div class="profile-avatar" id="profile-avatar">${avatar?'<img src="'+esc(avatar)+'" alt="Profile photo">':esc(initials||"IG")}</div><h2>${esc(fullName||"Student profile")}</h2><p>${esc(session.user.email)}</p><span class="pill success">${esc(profile?.role||"student")}</span><div class="profile-summary-links"><button class="text-link" data-nav="dashboard">← Back to my learning</button></div></aside>
 <div class="profile-form-card"><div class="profile-form-heading"><div><span class="eyebrow">PERSONAL INFORMATION</span><h2>Edit your details</h2></div><span class="profile-lock">🔒 Secure update</span></div>
 <form id="profile-form"><label class="field">Full name<input id="profile-name" required maxlength="120" value="${esc(fullName)}" autocomplete="name"></label>
 <label class="field">Phone number<input id="profile-phone" type="tel" required minlength="7" maxlength="20" pattern="[0-9+() .-]{7,20}" value="${esc(phoneNumber)}" autocomplete="tel"><small class="muted">No phone verification is required.</small></label>
 <label class="field">Profile photo URL <span class="muted">(optional)</span><input id="profile-avatar-url" type="url" placeholder="https://example.com/photo.jpg" value="${esc(avatar)}"></label>
 <label class="field">Email address<input value="${esc(session.user.email)}" readonly disabled><small class="muted">Sign-in email is managed separately by account security.</small></label>
 <div class="profile-security"><span class="eyebrow">CONFIRM IT'S YOU</span><p>Enter your current account password to authorise profile changes.</p>${session.user.app_metadata?.provider==="google"?'<p>Google accounts use your signed-in session to authorise these changes. No password is required.</p>':'<label class="field">Current password<input id="profile-password" type="password" required autocomplete="current-password" placeholder="Enter your current password"></label>'}</div>
 <div class="profile-form-actions"><button type="button" class="btn btn-outline" data-nav="dashboard">Cancel</button><button class="btn btn-primary" id="save-profile" type="submit">Save profile changes ↗</button></div></form></div></section>`,"profile");
 const avatarInput=$("#profile-avatar-url"),avatarBox=$("#profile-avatar");
 const renderAvatar=value=>{avatarBox.innerHTML=value?'<img src="'+esc(value)+'" alt="Profile photo preview">':esc(initials||"IG");const img=$("img",avatarBox);if(img)img.addEventListener("error",()=>{avatarBox.textContent=initials||"IG";},{once:true});};
 avatarInput.addEventListener("input",()=>renderAvatar(avatarInput.value.trim()));
 $("#profile-form").onsubmit=async e=>{e.preventDefault();const button=$("#save-profile");button.disabled=true;button.textContent="Verifying…";try{
  if(session.user.app_metadata?.provider!=="google"){
   const verify=await supabase.auth.signInWithPassword({email:session.user.email,password:$("#profile-password").value});
   if(verify.error)throw new Error("Password confirmation failed. Please check your current password.");
  }
  const name=$("#profile-name").value.trim(),phone=$("#profile-phone").value.trim(),image=$("#profile-avatar-url").value.trim();
  if(image){const parsed=new URL(image);if(parsed.protocol!=="https:"||parsed.username||parsed.password)throw new Error("Use a public HTTPS image URL.");
   await validateAvatar(image);}
  const {error}=await supabase.from("profiles").update({full_name:name,phone_number:phone,avatar_url:image||null}).eq("id",session.user.id);
  if(error)throw error;await refreshSession();notice("Your profile has been updated.");const pending=sessionStorage.getItem("ig-pending-course");if(pending){sessionStorage.removeItem("ig-pending-course");return navigate("course",pending);}profilePage();
 }catch(err){notice(err.message||"Unable to update profile.","error");button.disabled=false;button.textContent="Save profile changes ↗";}};
}

async function dashboardPage() {
  await refreshSession();
  const [{data:enrolments},{data:requests}] = await Promise.all([
    supabase.from("enrollments").select("id,status,enrolled_at,delivery_mode,courses(id,title,description)").eq("user_id",session.user.id),
    supabase.from("payment_submissions").select("id,status,amount,delivery_mode,created_at,courses(title)").eq("user_id",session.user.id).order("created_at",{ascending:false})
  ]);
  shell(`<section class="page-hero compact"><div class="container"><span class="eyebrow">STUDENT SPACE</span><h1>Welcome back, ${esc(profile?.full_name||session.user.email?.split("@")[0])}.</h1><p>Your courses, requests and learning progress — all in one place.</p></div></section><section class="section container"><div class="dash-heading"><div><span class="eyebrow">MY LEARNING</span><h2>Your enrolled courses</h2></div><button class="btn btn-outline" data-nav="courses">Explore courses ↗</button></div><div class="dash-courses">${(enrolments||[]).filter(e=>e.status!=="revoked").map(e=>`<article class="dash-course"><div class="dash-icon">IG</div><div><h3>${esc(e.courses?.title||"Course")}</h3><p>${esc(e.courses?.description||"Continue your course lessons.")}</p><span class="pill success">${esc(e.status)}</span> <span class="pill">${e.delivery_mode==="classroom"?"Physical classroom":"Online learning"}</span></div><button class="btn btn-primary btn-sm" data-open-course="${e.courses?.id}">Continue →</button></article>`).join("")||'<div class="empty-state">You have not enrolled in a course yet. Explore the catalogue to get started.</div>'}</div><div class="section-head request-title"><div><span class="eyebrow">ENROLMENT ACTIVITY</span><h2>Payment requests</h2></div></div><div class="request-list">${(requests||[]).map(r=>`<div class="request-row"><div><b>${esc(r.courses?.title||"Course")}</b><small>${new Date(r.created_at).toLocaleDateString()} · ${r.delivery_mode==="classroom"?"Physical classroom":"Online learning"}</small></div><span>${money(r.amount)}</span><span class="pill ${r.status==="approved"?"success":r.status==="rejected"?"danger":"pending"}">${esc(r.status)}</span></div>`).join("")||'<p class="muted">No payment requests yet.</p>'}</div></section>`,"dashboard");
  app.querySelectorAll("[data-open-course]").forEach(el=>el.onclick=()=>navigate("course",el.dataset.openCourse));
}

async function adminPage() {
  await refreshSession(); if(profile?.role!=="admin")return navigate("dashboard");
  const [{data:payments},{data:allCourses},{data:students}] = await Promise.all([
    supabase.from("payment_submissions").select("id,user_id,course_id,amount,payment_reference,proof_path,delivery_mode,status,created_at,profiles(full_name),courses(title)").order("created_at",{ascending:false}),
    supabase.from("courses").select("*").order("created_at",{ascending:false}),
    supabase.from("profiles").select("id,full_name,role,phone_number,verified_at").eq("role","student").order("created_at",{ascending:false}).limit(100)
  ]);
  shell(`<section class="page-hero compact"><div class="container"><span class="eyebrow">ACADEMY MANAGEMENT</span><h1>Admin workspace.</h1><p>Manage courses, review payment proofs and activate student enrolments.</p></div></section><section class="section container"><div class="admin-stats"><div><small>COURSES</small><b>${allCourses?.length||0}</b></div><div><small>STUDENTS</small><b>${students?.length||0}</b></div><div><small>PAYMENT REQUESTS</small><b>${(payments||[]).filter(p=>p.status==="pending").length}</b></div></div><div class="admin-section-head"><div><span class="eyebrow">STUDENT MANAGEMENT</span><h2>Students</h2></div></div><div class="admin-course-list">${(students||[]).map(u=>`<div class="admin-course"><div><b>${esc(u.full_name||"Student")}</b><small>${esc(u.phone_number||"No phone")} · ${u.verified_at?"Verified":"Unverified"}</small></div><div class="admin-course-actions">${u.verified_at?"":`<button class="btn btn-outline btn-sm" data-verify-user="${u.id}">Verify</button>`}<button class="btn btn-outline btn-sm" data-delete-user="${u.id}">Delete</button></div></div>`).join("")}</div><div class="admin-section-head"><div><span class="eyebrow">COURSE CATALOGUE</span><h2>Manage courses</h2></div><button class="btn btn-primary" id="new-course">+ Add course</button></div><div class="admin-course-list">${(allCourses||[]).map(c=>`<div class="admin-course"><div><b>${esc(c.title)}</b><small>${coursePrice(c)} · ${esc(c.status)} · ${esc(c.availability_status||"available")}</small></div><div class="admin-course-actions"><button class="btn btn-outline btn-sm" data-course-edit="${c.id}">Edit details</button><button class="btn btn-outline btn-sm" data-course-lessons="${c.id}">Manage lessons</button></div></div>`).join("")}</div><div class="section-head request-title"><div><span class="eyebrow">MANUAL VERIFICATION</span><h2>Payment submissions</h2></div></div><div class="admin-payments">${(payments||[]).map(p=>`<article class="payment-row"><div><b>${esc(p.profiles?.full_name||p.user_id)}</b><small>${esc(p.courses?.title||"Course")} · ${new Date(p.created_at).toLocaleString()}</small><small>Amount: ${money(p.amount)} · ${p.delivery_mode==="classroom"?"Physical classroom":"Online"} · Ref: ${esc(p.payment_reference||"—")}</small></div><span class="pill ${p.status==="approved"?"success":p.status==="rejected"?"danger":"pending"}">${esc(p.status)}</span><div class="payment-actions">${p.proof_path?'<button class="text-link" data-proof="'+esc(p.proof_path)+'">View receipt ↗</button>':""}${p.status==="pending"?'<button class="btn btn-primary btn-sm" data-approve="'+p.id+'" data-user="'+p.user_id+'" data-course="'+p.course_id+'" data-mode="'+(p.delivery_mode||"online")+'">Approve & enrol</button><button class="btn btn-outline btn-sm" data-reject="'+p.id+'">Reject</button>':""}</div></article>`).join("")||'<div class="empty-state">No payment submissions yet.</div>'}</div></section>`,"admin");
  app.querySelectorAll("[data-verify-user],[data-delete-user]").forEach(el=>el.onclick=async()=>{const deleting=!!el.dataset.deleteUser; if(deleting&&!confirm("Permanently delete this student and associated records?"))return;el.disabled=true;const {error}=await supabase.functions.invoke("admin-manage-user",{body:{action:deleting?"delete":"verify",user_id:el.dataset.deleteUser||el.dataset.verifyUser}});if(error){el.disabled=false;return notice(error.message,"error");}notice(deleting?"Student deleted.":"Student verified.");adminPage();});
  $("#new-course").onclick=()=>courseEditor();
  app.querySelectorAll("[data-approve]").forEach(el=>el.onclick=()=>approvePayment(el));
  app.querySelectorAll("[data-reject]").forEach(el=>el.onclick=()=>rejectPayment(el.dataset.reject));
  app.querySelectorAll("[data-proof]").forEach(el=>el.onclick=()=>viewProof(el.dataset.proof));
  app.querySelectorAll("[data-course-edit]").forEach(el=>el.onclick=()=>courseEditor(allCourses.find(c=>c.id===el.dataset.courseEdit)));
  app.querySelectorAll("[data-course-lessons]").forEach(el=>el.onclick=()=>lessonEditor(el.dataset.courseLessons));
}
async function approvePayment(el) {
  el.disabled=true;
  const {error:enrolError}=await supabase.from("enrollments").upsert({user_id:el.dataset.user,course_id:el.dataset.course,status:"active",delivery_mode:el.dataset.mode||"online"},{onConflict:"user_id,course_id"});
  if(enrolError){notice(enrolError.message,"error");el.disabled=false;return;}
  const {error}=await supabase.from("payment_submissions").update({status:"approved",reviewed_at:new Date().toISOString(),reviewed_by:session.user.id}).eq("id",el.dataset.approve);
  if(error){notice(error.message,"error");el.disabled=false;return;}
  notice("Payment approved and student enrolled.");adminPage();
}
async function rejectPayment(id) {
  const {error}=await supabase.from("payment_submissions").update({status:"rejected",reviewed_at:new Date().toISOString(),reviewed_by:session.user.id}).eq("id",id);
  if(error)return notice(error.message,"error");notice("Payment request rejected.");adminPage();
}
async function viewProof(path) {
  const {data,error}=await supabase.storage.from("payment-proofs").createSignedUrl(path,180);
  if(error)return notice(error.message,"error");window.open(data.signedUrl,"_blank","noopener");
}
function courseEditor(course = null) {
  const editing = !!course;
  const modes = course?.delivery_modes || ["online","classroom"];
  const modal=document.createElement("div");modal.className="modal-backdrop";
  modal.innerHTML=`<div class="modal"><button class="modal-close">×</button><span class="eyebrow">${editing?"EDIT COURSE":"NEW COURSE"}</span><h2>${editing?"Update course details":"Create a course"}</h2>
    <form id="course-form">
      <div class="editor-grid">
        <label class="field">Course number<input id="c-number" value="${esc(course?.course_number||"")}" placeholder="01"></label>
        <label class="field">Course tag<input id="c-tag" value="${esc(course?.tag||"")}" placeholder="BEGINNER"></label>
      </div>
      <label class="field">Course title<input id="c-title" required value="${esc(course?.title||"")}"></label>
      <label class="field">URL slug<input id="c-slug" required value="${esc(course?.slug||"")}" placeholder="ig-basic-share-market"></label>
      <label class="field">Short description<textarea id="c-desc" rows="2">${esc(course?.description||"")}</textarea></label>
      <label class="field">Full description<textarea id="c-full-desc" rows="4">${esc(course?.full_description||"")}</textarea></label>
      <div class="editor-grid">
        <label class="field">Level<input id="c-level" value="${esc(course?.level||"")}" placeholder="Beginner / Intermediate"></label>
        <label class="field">Duration<input id="c-duration" value="${esc(course?.duration||"")}" placeholder="8 Weeks"></label>
      </div>
      <div class="editor-grid">
        <label class="field">Course fee (NPR)<input id="c-price" type="number" min="0" step="1" value="${Number(course?.price||0)}"></label>
        <label class="field">Thumbnail image URL<input id="c-thumb" type="url" value="${esc(course?.thumbnail_url||"")}" placeholder="https://..."></label>
      </div>
      <label class="field">What students will learn (one item per line)<textarea id="c-features" rows="5">${esc((course?.features||[]).join("\n"))}</textarea></label>
      <label class="field">Key features (one item per line)<textarea id="c-key-features" rows="3">${esc((course?.key_features||[]).join("\n"))}</textarea></label>
      <div class="field"><span>Available learning formats</span><label class="check"><input id="c-online" type="checkbox" ${modes.includes("online")?"checked":""}> Online</label><label class="check"><input id="c-classroom" type="checkbox" ${modes.includes("classroom")?"checked":""}> Physical classroom</label></div>
      <div class="editor-grid">
        <label class="field">Publication<select id="c-status"><option value="draft" ${course?.status==="draft"?"selected":""}>Draft</option><option value="published" ${!course||course.status==="published"?"selected":""}>Published</option><option value="archived" ${course?.status==="archived"?"selected":""}>Archived</option></select></label>
        <label class="field">Availability<select id="c-availability"><option value="available" ${course?.availability_status!=="coming_soon"?"selected":""}>Available for enrolment</option><option value="coming_soon" ${course?.availability_status==="coming_soon"?"selected":""}>Coming soon</option></select></label>
      </div>
      <label class="check"><input id="c-free" type="checkbox" ${course?.is_free?"checked":""}> This is a free course</label>
      <label class="check"><input id="c-featured" type="checkbox" ${course?.featured?"checked":""}> Feature on academy homepage</label>
      <button class="btn btn-primary full">${editing?"Save course changes":"Create course"}</button>
    </form></div>`;
  app.append(modal);$(".modal-close",modal).onclick=()=>modal.remove();
  $("#c-title",modal).addEventListener("input",()=>{if(!editing)$("#c-slug",modal).value=$("#c-title",modal).value.toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");});
  $("#course-form",modal).onsubmit=async e=>{
    e.preventDefault();
    const delivery_modes=[...($("#c-online",modal).checked?["online"]:[]),...($("#c-classroom",modal).checked?["classroom"]:[])];
    if(!delivery_modes.length)return notice("Select at least one learning format.","error");
    const status=$("#c-status",modal).value;
    const payload={
      course_number:$("#c-number",modal).value.trim()||null,tag:$("#c-tag",modal).value.trim()||null,
      title:$("#c-title",modal).value.trim(),slug:$("#c-slug",modal).value.trim(),
      description:$("#c-desc",modal).value.trim(),full_description:$("#c-full-desc",modal).value.trim(),
      level:$("#c-level",modal).value.trim()||null,duration:$("#c-duration",modal).value.trim()||null,
      price:Number($("#c-price",modal).value||0),currency_code:"NPR",thumbnail_url:$("#c-thumb",modal).value.trim()||null,
      features:$("#c-features",modal).value.split("\n").map(x=>x.trim()).filter(Boolean),
      key_features:$("#c-key-features",modal).value.split("\n").map(x=>x.trim()).filter(Boolean),
      delivery_modes,is_free:$("#c-free",modal).checked,featured:$("#c-featured",modal).checked,
      availability_status:$("#c-availability",modal).value,status,
      published_at:status==="published"?(course?.published_at||new Date().toISOString()):null
    };
    const query=editing?supabase.from("courses").update(payload).eq("id",course.id):supabase.from("courses").insert(payload);
    const {error}=await query;
    if(error)return notice(error.message,"error");
    modal.remove();notice(editing?"Course updated.":"Course created.");adminPage();
  };
}

async function lessonEditor(courseId) {
  const {data:modules}=await supabase.from("course_modules").select("id,title").eq("course_id",courseId).order("sort_order");
  const modal=document.createElement("div");modal.className="modal-backdrop";
  modal.innerHTML=`<div class="modal"><button class="modal-close">×</button><span class="eyebrow">CURRICULUM BUILDER</span><h2>Add course content</h2><form id="module-form"><label class="field">New module title<input id="module-title" required></label><button class="btn btn-outline full">Add module</button></form><hr><form id="lesson-form"><label class="field">Module<select id="module-id" required>${(modules||[]).map(m=>`<option value="${m.id}">${esc(m.title)}</option>`).join("")}</select></label><label class="field">Lesson title<input id="lesson-title" required></label><label class="field">R2 video object key<input id="lesson-key" placeholder="courses/example/lesson-01.mp4"></label><label class="check"><input id="lesson-preview" type="checkbox"> Free preview lesson</label><label class="check"><input id="lesson-published" type="checkbox" checked> Publish lesson</label><button class="btn btn-primary full">Add lesson</button></form><small class="muted">Upload video files to the private R2 bucket separately; store only the object key here.</small></div>`;
  app.append(modal);$(".modal-close",modal).onclick=()=>modal.remove();
  $("#module-form",modal).onsubmit=async e=>{e.preventDefault();const {error}=await supabase.from("course_modules").insert({course_id:courseId,title:$("#module-title").value,sort_order:(modules||[]).length});if(error)return notice(error.message,"error");modal.remove();notice("Module added. Open the curriculum builder again to add lessons.");lessonEditor(courseId);};
  $("#lesson-form",modal).onsubmit=async e=>{e.preventDefault();const title=$("#lesson-title").value;const {error}=await supabase.from("lessons").insert({course_id:courseId,module_id:$("#module-id").value,title,video_object_key:$("#lesson-key").value||null,is_preview:$("#lesson-preview").checked,published:$("#lesson-published").checked,sort_order:0});if(error)return notice(error.message,"error");modal.remove();notice("Lesson added.");adminPage();};
}
async function lessonPage(lessonId) {
  await refreshSession();
  const {data:lesson}=await supabase.from("lessons").select("id,title,description,course_id,video_object_key,course_modules(title)").eq("id",lessonId).single();
  if(!lesson)return navigate("dashboard");
  currentLesson=lesson;
  shell(`<section class="section container player-page"><a href="#" class="back-link" data-nav="dashboard">← My learning</a><span class="eyebrow">NOW LEARNING · ${esc(lesson.course_modules?.title||"")}</span><h1>${esc(lesson.title)}</h1><div class="video-frame"><video id="lesson-video" controls playsinline preload="metadata"></video><div class="video-placeholder" id="video-placeholder"><span>▶</span><b>Your lesson is ready</b><small>Press play to start the protected stream</small><button class="btn btn-primary" id="start-video">Start lesson</button></div></div><p class="detail-copy">${esc(lesson.description||"Take notes and learn at your own pace.")}</p></section>`,"dashboard");
  $("#start-video").onclick=async()=>{const btn=$("#start-video");btn.disabled=true;btn.textContent="Authorising…";try{const {data:{session:s}}=await supabase.auth.getSession();const response=await fetch(`${workerUrl}/api/lessons/${lesson.id}/session`,{method:"POST",credentials:"include",headers:{Authorization:`Bearer ${s.access_token}`}});if(!response.ok)throw new Error(await response.text());$("#video-placeholder").hidden=true;const video=$("#lesson-video");video.crossOrigin="use-credentials";video.src=`${workerUrl}/api/lessons/${lesson.id}/stream`;await video.play();}catch(e){notice(e.message||"Unable to start video","error");btn.disabled=false;btn.textContent="Try again";}};
}
async function init() {
  await refreshSession();
  supabase.auth.onAuthStateChange((_event,newSession)=>{session=newSession;setTimeout(()=>refreshSession(),0);});
  const googleReturn=sessionStorage.getItem("ig-google-return");
  const requested=new URLSearchParams(location.search).get("course");
  if(requested==="basic-to-advance-online"){
    if(!session){sessionStorage.setItem("ig-pending-slug",requested);return authPage("login");}
    const {data:c}=await supabase.from("courses").select("id").eq("slug",requested).maybeSingle();
    if(c){history.replaceState(null,"",location.pathname);sessionStorage.removeItem("ig-pending-slug");if(!profile?.phone_number){sessionStorage.setItem("ig-pending-course",c.id);return navigate("profile");}return navigate("course",c.id);}
  }
  const pending=sessionStorage.getItem("ig-pending-course");
  if(session&&sessionStorage.getItem("ig-pending-slug")){location.replace(location.pathname+"?course=basic-to-advance-online");return;}
  if(session&&pending){sessionStorage.removeItem("ig-google-return");sessionStorage.removeItem("ig-pending-course");return navigate("course",pending);}
  if(googleReturn){sessionStorage.removeItem("ig-google-return");if(session){navigate("dashboard");return;}navigate("login");return;}
  navigate("home");
}
document.addEventListener("click",e=>{const card=e.target.closest("[data-course]");if(card)navigate("course",card.dataset.course);});
init();
