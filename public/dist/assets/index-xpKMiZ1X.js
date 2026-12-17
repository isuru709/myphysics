(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const c of document.querySelectorAll('link[rel="modulepreload"]'))l(c);new MutationObserver(c=>{for(const r of c)if(r.type==="childList")for(const i of r.addedNodes)i.tagName==="LINK"&&i.rel==="modulepreload"&&l(i)}).observe(document,{childList:!0,subtree:!0});function t(c){const r={};return c.integrity&&(r.integrity=c.integrity),c.referrerPolicy&&(r.referrerPolicy=c.referrerPolicy),c.crossOrigin==="use-credentials"?r.credentials="include":c.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function l(c){if(c.ep)return;c.ep=!0;const r=t(c);fetch(c.href,r)}})();class Me{constructor(){this.routes={},this.currentRoute=null,this.beforeEach=null,window.addEventListener("hashchange",()=>this.resolve())}addRoute(e,t){this.routes[e]=t}navigate(e){window.location.hash="#"+e}resolve(){const e=window.location.hash.slice(1)||"/login",[t,l]=e.split("?"),c={};if(l&&l.split("&").forEach(i=>{const[s,n]=i.split("=");c[decodeURIComponent(s)]=decodeURIComponent(n||"")}),this.beforeEach&&!this.beforeEach(t,this.currentRoute))return;const r=this.routes[t];if(r)this.currentRoute=t,r(c);else{for(const i in this.routes)if(i.includes(":")){const s=i.split("/"),n=t.split("/");if(s.length===n.length&&s.every((d,u)=>d.startsWith(":")||d===n[u])){const d={};s.forEach((u,p)=>{u.startsWith(":")&&(d[u.slice(1)]=n[p])}),this.currentRoute=t,this.routes[i]({...c,...d});return}}this.navigate("/login")}}getCurrentPath(){return(window.location.hash.slice(1)||"/login").split("?")[0]}}const E=new Me;class Te{constructor(){this.state={user:null,userProfile:null,role:null,selectedBatch:null,sidebarCollapsed:!1,loading:!0},this.listeners={}}get(e){return this.state[e]}set(e,t){this.state[e]=t,this.notify(e,t)}on(e,t){return this.listeners[e]||(this.listeners[e]=[]),this.listeners[e].push(t),()=>{this.listeners[e]=this.listeners[e].filter(l=>l!==t)}}notify(e,t){this.listeners[e]&&this.listeners[e].forEach(l=>l(t))}reset(){this.state.user=null,this.state.userProfile=null,this.state.role=null,this.state.selectedBatch=null}}const f=new Te,Se={apiKey:"AIzaSyCO9fnEd5KTJo6Dmjt5h06SDuiUAhkAdsw",authDomain:"myphysicss.firebaseapp.com",projectId:"myphysicss",storageBucket:"myphysicss.firebasestorage.app",messagingSenderId:"837896518474",appId:"1:837896518474:web:0c066720ad51872a90dfb3",measurementId:"G-GB9JFJ92MJ"};firebase.initializeApp(Se);const N=firebase.auth(),g=firebase.firestore();firebase.storage();g.enablePersistence({synchronizeTabs:!0}).catch(a=>{console.warn("Persistence failed:",a.code)});let Q=null;function y(a,e="info",t=4e3){Q||(Q=document.createElement("div"),Q.className="toast-container",document.body.appendChild(Q));const l={success:"✓",error:"✕",warning:"⚠",info:"ℹ"},c=document.createElement("div");c.className=`toast toast-${e}`,c.innerHTML=`
    <span class="toast-icon">${l[e]||"ℹ"}</span>
    <span>${a}</span>
    <button class="toast-close" onclick="this.parentElement.remove()">✕</button>
  `,Q.appendChild(c),setTimeout(()=>{c.style.animation="slideOutRight 0.3s ease forwards",setTimeout(()=>c.remove(),300)},t)}function _(a){return a?(a.toDate?a.toDate():new Date(a)).toLocaleDateString("en-US",{year:"numeric",month:"short",day:"numeric"}):"—"}function X(a){return a?(a.toDate?a.toDate():new Date(a)).toLocaleDateString("en-US",{year:"numeric",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"}):"—"}function le(a){if(!a)return"";const e=a.toDate?a.toDate():new Date(a),t=Math.floor((new Date-e)/1e3),l=[{label:"year",seconds:31536e3},{label:"month",seconds:2592e3},{label:"week",seconds:604800},{label:"day",seconds:86400},{label:"hour",seconds:3600},{label:"minute",seconds:60}];for(const c of l){const r=Math.floor(t/c.seconds);if(r>=1)return`${r} ${c.label}${r>1?"s":""} ago`}return"just now"}function fe(a,e=100){return a?a.length>e?a.substring(0,e)+"...":a:""}function he(a,e=300){let t;return(...l)=>{clearTimeout(t),t=setTimeout(()=>a(...l),e)}}function q(a){return a?a.split(" ").map(e=>e[0]).join("").toUpperCase().slice(0,2):"?"}function F(a){return new Promise(e=>{const t=document.createElement("div");t.className="modal-overlay",t.innerHTML=`
      <div class="modal" style="max-width: 400px;">
        <div class="modal-body" style="text-align: center; padding: 2rem;">
          <div style="font-size: 3rem; margin-bottom: 1rem;">⚠️</div>
          <h3 style="margin-bottom: 0.5rem;">Are you sure?</h3>
          <p style="color: var(--neutral-400); font-size: var(--fs-sm); margin-bottom: 1.5rem;">${a}</p>
          <div style="display: flex; gap: 0.75rem; justify-content: center;">
            <button class="btn btn-secondary" id="confirm-cancel">Cancel</button>
            <button class="btn btn-danger" id="confirm-yes">Yes, Continue</button>
          </div>
        </div>
      </div>
    `,document.body.appendChild(t),t.querySelector("#confirm-cancel").onclick=()=>{t.remove(),e(!1)},t.querySelector("#confirm-yes").onclick=()=>{t.remove(),e(!0)}})}function Ae(a){return new Promise(e=>{const t=document.createElement("div");t.className="modal-overlay",t.innerHTML=`
      <div class="modal" style="max-width: 400px;">
        <div class="modal-body" style="text-align: center; padding: 2rem;">
          <div style="font-size: 3rem; margin-bottom: 1rem;">🔒</div>
          <h3 style="margin-bottom: 0.5rem;">Admin Verification</h3>
          <p style="color: var(--neutral-400); font-size: var(--fs-sm); margin-bottom: 1.5rem;">${a}</p>
          <input type="password" id="confirm-password-input" class="form-input" style="margin-bottom: 1.5rem;" placeholder="Enter your password" autofocus />
          <div style="display: flex; gap: 0.75rem; justify-content: center;">
            <button class="btn btn-secondary" id="confirm-cancel">Cancel</button>
            <button class="btn btn-danger" id="confirm-yes">Confirm</button>
          </div>
        </div>
      </div>
    `,document.body.appendChild(t);const l=t.querySelector("#confirm-password-input");setTimeout(()=>l.focus(),50),t.querySelector("#confirm-cancel").onclick=()=>{t.remove(),e(null)},t.querySelector("#confirm-yes").onclick=()=>{t.remove(),e(l.value)},l.addEventListener("keypress",c=>{c.key==="Enter"&&(t.remove(),e(l.value))})})}function de(a=0,e=!0,t=""){const l=[1,2,3,4,5].map(c=>`<span class="star ${c<=a?"filled":""}" data-value="${c}">★</span>`).join("");return`<div class="star-rating ${e?"readonly":""}" ${t?`data-id="${t}"`:""}>${l}</div>`}const G="myphysicslanka@gmail.com";async function we(){const a=N.currentUser;if(!a)throw new Error("No user is signed in.");await a.sendEmailVerification()}async function He(a){try{await N.sendPasswordResetEmail(a)}catch(e){if(e.code==="auth/invalid-email")throw new Error("Please enter a valid email address.")}}async function Ce(a,e){try{let t;if(a.toLowerCase()===G){try{t=await N.signInWithEmailAndPassword(a,e)}catch(i){if(i.code==="auth/user-not-found")console.log("Admin account not found, creating..."),t=await N.createUserWithEmailAndPassword(a,e);else throw i}let c={role:"admin",status:"approved",fullName:"Super Admin",email:G};try{const i=await g.collection("users").doc(t.user.uid).get();i.exists?c={...c,...i.data()}:await g.collection("users").doc(t.user.uid).set({role:"admin",status:"approved",email:G,fullName:"Super Admin",createdAt:firebase.firestore.FieldValue.serverTimestamp()})}catch(i){console.warn("Firestore admin doc write failed (check rules):",i.message)}const r={uid:t.user.uid,...c};return f.set("user",t.user),f.set("userProfile",r),f.set("role","admin"),r}t=await N.signInWithEmailAndPassword(a,e);const l=await ce(t.user.uid);if(!l){const c=await g.collection("pendingRegistrations").doc(t.user.uid).get();if(c.exists)if(t.user.emailVerified){const r=await ee(t.user);return f.set("user",t.user),f.set("userProfile",r),f.set("role","pending"),{...r,role:"pending"}}else return f.set("user",t.user),f.set("userProfile",{uid:t.user.uid,...c.data()}),f.set("role","unverified"),{uid:t.user.uid,...c.data(),role:"unverified"};throw await N.signOut(),new Error("Account not found in system.")}if(l.role==="student"&&l.banned===!0)throw await N.signOut(),f.set("userProfile",l),f.set("role","banned"),new Error("Your account has been temporarily suspended. Please contact your instructor or admin.");return l.role==="student"&&l.status!=="approved"?(f.set("user",t.user),f.set("userProfile",l),f.set("role","pending"),{...l,role:"pending"}):l.role==="student"&&!t.user.emailVerified?(f.set("user",t.user),f.set("userProfile",l),f.set("role","unverified"),{...l,role:"unverified"}):(f.set("user",t.user),f.set("userProfile",l),f.set("role",l.role),l)}catch(t){console.error("Login error:",t.code,t.message);const l={"auth/user-not-found":"No account found with this email.","auth/wrong-password":"Incorrect password.","auth/invalid-email":"Invalid email address.","auth/too-many-requests":"Too many attempts. Try again later.","auth/invalid-credential":"Invalid email or password."};throw new Error(l[t.code]||t.message)}}async function Pe(a,e){try{const t=await N.createUserWithEmailAndPassword(a.email,e);try{await t.user.sendEmailVerification()}catch(l){console.warn("Failed to send verification email:",l.message)}return await g.collection("pendingRegistrations").doc(t.user.uid).set({email:a.email,fullName:a.fullName,alYear:a.alYear,stream:a.stream,district:a.district,registrationNo:a.registrationNo,nic:a.nic,school:a.school,hometown:a.hometown,guardianName:a.guardianName,guardianRelation:a.guardianRelation,guardianContact:a.guardianContact,createdAt:firebase.firestore.FieldValue.serverTimestamp()}),f.set("user",t.user),f.set("userProfile",{uid:t.user.uid,email:a.email,fullName:a.fullName}),f.set("role","unverified"),!0}catch(t){throw t.code==="auth/email-already-in-use"?new Error("An account with this email already exists."):t}}async function ee(a){const e=await g.collection("pendingRegistrations").doc(a.uid).get();if(!e.exists)throw new Error("No pending registration found.");const t=e.data(),l={role:"student",status:"pending",email:t.email,fullName:t.fullName,alYear:t.alYear,stream:t.stream,district:t.district,registrationNo:t.registrationNo,nic:t.nic,school:t.school,hometown:t.hometown,guardianName:t.guardianName,guardianRelation:t.guardianRelation,guardianContact:t.guardianContact,profilePhotoUrl:"",createdAt:t.createdAt||firebase.firestore.FieldValue.serverTimestamp()};return await g.collection("users").doc(a.uid).set(l),await g.collection("pendingRegistrations").doc(a.uid).delete(),{uid:a.uid,...l}}async function ze(){const a=N.currentUser;if(!a)throw new Error("No user signed in.");try{await g.collection("pendingRegistrations").doc(a.uid).delete()}catch(e){console.warn("Failed to delete pending doc:",e.message)}await a.delete(),f.reset()}async function ce(a){const e=await g.collection("users").doc(a).get();return e.exists?{uid:a,...e.data()}:null}async function Ne(a,e){try{await g.collection("users").doc(a).update(e);const t=await ce(a);return f.set("userProfile",t),t}catch(t){throw new Error("Failed to update profile: "+t.message)}}async function Re(a,e){try{const t=N.currentUser,l=firebase.auth.EmailAuthProvider.credential(t.email,a);await t.reauthenticateWithCredential(l),await t.updatePassword(e)}catch(t){const l={"auth/wrong-password":"Current password is incorrect.","auth/weak-password":"New password is too weak (min 6 characters)."};throw new Error(l[t.code]||t.message)}}async function ae(){await N.signOut(),f.reset(),E.navigate("/login")}function De(){return new Promise(a=>{N.onAuthStateChanged(async e=>{if(e)if(e.email?.toLowerCase()===G){let t={role:"admin",status:"approved",fullName:"Super Admin",email:G};try{const r=await g.collection("users").doc(e.uid).get();r.exists&&(t={...t,...r.data()})}catch(r){console.warn("Firestore read failed for admin:",r.message)}const l={uid:e.uid,...t};f.set("user",e),f.set("userProfile",l),f.set("role","admin");const c=localStorage.getItem("selectedBatch");c&&f.set("selectedBatch",c)}else{const t=await ce(e.uid);if(t&&(t.role!=="student"||t.status==="approved"))if(t.role==="student"&&t.banned===!0)await N.signOut(),f.set("userProfile",t),f.set("role","banned");else if(t.role==="student"&&!e.emailVerified)f.set("user",e),f.set("userProfile",t),f.set("role","unverified");else{f.set("user",e),f.set("userProfile",t),f.set("role",t.role);const l=localStorage.getItem("selectedBatch");l&&f.set("selectedBatch",l)}else if(t&&t.role==="student"&&t.status==="pending")f.set("user",e),f.set("userProfile",t),f.set("role","pending");else if(!t)try{const l=await g.collection("pendingRegistrations").doc(e.uid).get();if(l.exists)if(e.emailVerified){const c=await ee(e);f.set("user",e),f.set("userProfile",c),f.set("role","pending")}else f.set("user",e),f.set("userProfile",{uid:e.uid,...l.data()}),f.set("role","unverified")}catch(l){console.warn("Failed to check pendingRegistrations:",l.message)}}f.set("loading",!1),a()})})}function qe(a){a.innerHTML=`
    <div class="login-page">
      <div class="login-bg-orb login-bg-orb-1"></div>
      <div class="login-bg-orb login-bg-orb-2"></div>
      <div class="login-card">
        <div class="login-logo">⚛️</div>
        <h1>Welcome Back</h1>
        <p class="login-sub">Sri Lankan A/L Physics Excellence Platform</p>
        <form id="login-form">
          <div class="form-group mb-4">
            <label class="form-label">Email Address</label>
            <input type="email" class="form-input" id="login-email" placeholder="Enter your email" required autocomplete="email" />
          </div>
          <div class="form-group mb-4">
            <label class="form-label">Password</label>
            <input type="password" class="form-input" id="login-password" placeholder="Enter your password" required autocomplete="current-password" />
          </div>
          <div style="text-align:right;margin-bottom:1.5rem;">
            <a href="#" id="forgot-password-link" style="font-size:var(--fs-sm);color:var(--accent-400);font-weight:500;text-decoration:none;">Forgot password?</a>
          </div>
          <button type="submit" class="btn btn-primary btn-block btn-lg" id="login-btn">
            Sign In
          </button>
        </form>
        <p style="text-align:center;margin-top:1.5rem;font-size:var(--fs-sm);color:var(--neutral-400);">
          New student? <a href="#/register" style="color:var(--accent-400);font-weight:600;">Register Here</a>
        </p>
      </div>
    </div>
    <div id="forgot-password-modal"></div>
  `,document.getElementById("login-form").addEventListener("submit",async t=>{t.preventDefault();const l=document.getElementById("login-btn"),c=document.getElementById("login-email").value.trim(),r=document.getElementById("login-password").value;l.disabled=!0,l.innerHTML='<span class="spinner"></span> Signing In...';try{const i=await Ce(c,r);if(i.role==="unverified"){E.navigate("/verify-email");return}if(i.role==="pending"){y("Your registration is pending admin approval.","info"),E.navigate("/pending");return}y(`Welcome back, ${i.fullName}!`,"success"),i.role==="student"?(f.set("selectedBatch",i.alYear),E.navigate("/student/dashboard")):E.navigate("/batch-select")}catch(i){y(i.message,"error"),l.disabled=!1,l.textContent="Sign In"}}),document.getElementById("forgot-password-link").addEventListener("click",t=>{t.preventDefault();const l=document.getElementById("forgot-password-modal");l.innerHTML=`
      <div class="modal-overlay" id="forgot-overlay">
        <div class="modal" style="max-width: 420px;">
          <div class="modal-header">
            <h3>🔑 Reset Password</h3>
            <button class="modal-close" id="close-forgot">✕</button>
          </div>
          <div class="modal-body" style="padding: 1.5rem;">
            <p style="font-size:var(--fs-sm);color:var(--neutral-400);margin-bottom:1.25rem;">
              Enter your email address and we'll send you a link to reset your password.
            </p>
            <div class="form-group mb-4">
              <label class="form-label">Email Address</label>
              <input type="email" class="form-input" id="forgot-email" placeholder="your@email.com" required />
            </div>
            <button class="btn btn-primary btn-block" id="send-reset-btn">Send Reset Link</button>
            <div id="forgot-success" style="display:none;margin-top:1rem;text-align:center;">
              <div style="font-size:2rem;margin-bottom:0.5rem;">✉️</div>
              <p style="font-size:var(--fs-sm);color:var(--success-400);font-weight:500;">If an account exists with that email, a password reset link has been sent.</p>
              <p style="font-size:var(--fs-xs);color:var(--neutral-500);margin-top:0.5rem;">Please check your inbox and spam folder.</p>
            </div>
          </div>
        </div>
      </div>
    `,document.getElementById("close-forgot").onclick=()=>l.innerHTML="",document.getElementById("forgot-overlay").onclick=r=>{r.target===r.currentTarget&&(l.innerHTML="")};const c=document.getElementById("login-email").value.trim();c&&(document.getElementById("forgot-email").value=c),document.getElementById("send-reset-btn").addEventListener("click",async()=>{const r=document.getElementById("forgot-email"),i=r.value.trim();if(!i){y("Please enter your email address","warning");return}const s=document.getElementById("send-reset-btn");s.disabled=!0,s.innerHTML='<span class="spinner"></span> Sending...';try{await He(i)}catch(n){y(n.message,"error"),s.disabled=!1,s.textContent="Send Reset Link";return}s.style.display="none",r.closest(".form-group").style.display="none",document.querySelector("#forgot-password-modal .modal-body p:first-child").style.display="none",document.getElementById("forgot-success").style.display="block"})})}async function je(a){let e='<option value="">Select Year</option>';try{const l=(await g.collection("batches").get()).docs.map(c=>c.id).sort();e+=l.map(c=>`<option value="${c}">${c}</option>`).join("")}catch(t){console.error("Failed to load batches:",t)}a.innerHTML=`
    <div class="login-page" style="padding: 2rem;">
      <div class="login-bg-orb login-bg-orb-1"></div>
      <div class="login-bg-orb login-bg-orb-2"></div>
      <div class="login-card" style="width:600px;max-height:90vh;overflow-y:auto;">
        <div class="login-logo">⚛️</div>
        <h1 style="font-size:var(--fs-xl);">Student Registration</h1>
        <p class="login-sub">Join the Physics Excellence Platform</p>
        <form id="register-form">
          <div class="form-row mb-4">
            <div class="form-group">
              <label class="form-label">Full Name (with Initials) *</label>
              <input type="text" class="form-input" id="reg-name" placeholder="e.g., K.A.I.S. Perera" required />
            </div>
            <div class="form-group">
              <label class="form-label">Email Address *</label>
              <input type="email" class="form-input" id="reg-email" placeholder="your@email.com" required />
            </div>
          </div>
          <div class="form-row mb-4">
            <div class="form-group">
              <label class="form-label">Password *</label>
              <input type="password" class="form-input" id="reg-password" placeholder="Min 6 characters" required minlength="6" />
              <div class="password-strength" id="pw-strength"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Confirm Password *</label>
              <input type="password" class="form-input" id="reg-confirm" placeholder="Re-enter password" required />
            </div>
          </div>
          <div class="form-row mb-4">
            <div class="form-group">
              <label class="form-label">A/L Year *</label>
              <select class="form-select" id="reg-alyear" required>
                ${e}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Stream *</label>
              <select class="form-select" id="reg-stream" required>
                <option value="">Select Stream</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Biology">Biology</option>
              </select>
            </div>
          </div>
          <div class="form-row mb-4">
            <div class="form-group">
              <label class="form-label">District *</label>
              <select class="form-select" id="reg-district" required>
                <option value="">Select District</option>
                <option value="Matara">Matara</option>
                <option value="Hambantota/Tangalle">Hambantota / Tangalle</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Registration No *</label>
              <input type="text" class="form-input" id="reg-regnum" placeholder="Unique ID" required />
            </div>
          </div>
          <div class="form-row mb-4">
            <div class="form-group">
              <label class="form-label">NIC Number *</label>
              <input type="text" class="form-input" id="reg-nic" placeholder="National ID" required />
            </div>
            <div class="form-group">
              <label class="form-label">School *</label>
              <input type="text" class="form-input" id="reg-school" placeholder="Your school name" required />
            </div>
          </div>
          <div class="form-row mb-4">
            <div class="form-group">
              <label class="form-label">Hometown *</label>
              <input type="text" class="form-input" id="reg-hometown" placeholder="Your hometown" required />
            </div>
            <div class="form-group">
              <label class="form-label">Guardian Name *</label>
              <input type="text" class="form-input" id="reg-guardian" placeholder="Guardian's full name" required />
            </div>
          </div>
          <div class="form-row mb-4">
            <div class="form-group">
              <label class="form-label">Guardian Relation *</label>
              <input type="text" class="form-input" id="reg-relation" placeholder="e.g., Father, Mother" required />
            </div>
            <div class="form-group">
              <label class="form-label">Guardian Contact *</label>
              <input type="tel" class="form-input" id="reg-contact" placeholder="07X XXXXXXX" required />
            </div>
          </div>
          <button type="submit" class="btn btn-primary btn-block btn-lg" id="register-btn">
            Submit Registration
          </button>
        </form>
        <p style="text-align:center;margin-top:1.5rem;font-size:var(--fs-sm);color:var(--neutral-400);">
          Already registered? <a href="#/login" style="color:var(--accent-400);font-weight:600;">Sign In</a>
        </p>
      </div>
    </div>
  `,document.getElementById("register-form").addEventListener("submit",async t=>{t.preventDefault();const l=document.getElementById("register-btn"),c=document.getElementById("reg-password").value,r=document.getElementById("reg-confirm").value;if(c!==r){y("Passwords do not match","error");return}l.disabled=!0,l.innerHTML='<span class="spinner"></span> Registering...';try{await Pe({email:document.getElementById("reg-email").value.trim(),fullName:document.getElementById("reg-name").value.trim(),alYear:document.getElementById("reg-alyear").value,stream:document.getElementById("reg-stream").value,district:document.getElementById("reg-district").value,registrationNo:document.getElementById("reg-regnum").value.trim(),nic:document.getElementById("reg-nic").value.trim(),school:document.getElementById("reg-school").value.trim(),hometown:document.getElementById("reg-hometown").value.trim(),guardianName:document.getElementById("reg-guardian").value.trim(),guardianRelation:document.getElementById("reg-relation").value.trim(),guardianContact:document.getElementById("reg-contact").value.trim()},c),y("Account created! Please verify your email.","success",6e3),E.navigate("/verify-email")}catch(i){y(i.message,"error"),l.disabled=!1,l.textContent="Submit Registration"}})}function Ue(a,e={}){const t=N.currentUser,l=t?.email||f.get("userProfile")?.email||"";if(e.mode==="verifyEmail"&&e.oobCode){a.innerHTML=`
          <div class="pending-screen">
            <div class="pending-card" style="max-width: 480px; text-align: center;">
              <div class="pending-icon" style="font-size: 3rem; margin-bottom: 1rem;">🔄</div>
              <h2 style="margin-bottom:0.5rem;">Verifying Email...</h2>
              <p style="color:var(--neutral-400);font-size:var(--fs-sm);">Please wait while we verify your email address.</p>
              <div class="spinner" style="margin: 2rem auto; width: 40px; height: 40px; border-width: 4px; border-color: var(--accent-400) transparent transparent transparent;"></div>
            </div>
          </div>
        `,N.applyActionCode(e.oobCode).then(async()=>{if(y("Email successfully verified!","success"),t){await t.reload();try{const s=await ee(t);f.set("userProfile",s),f.set("role","pending")}catch{f.set("role","pending")}E.navigate("/pending")}else a.innerHTML=`
                      <div class="pending-screen">
                        <div class="pending-card" style="max-width: 480px; text-align: center;">
                          <div class="pending-icon" style="font-size: 3rem; margin-bottom: 1rem;">✅</div>
                          <h2 style="margin-bottom:0.5rem;">Email Verified!</h2>
                          <p style="color:var(--neutral-400);font-size:var(--fs-sm);margin-bottom:2rem;">
                            Your email has been successfully verified. You can now sign in.
                          </p>
                          <a href="#/login" class="btn btn-primary" style="width:100%;max-width:280px;display:inline-block;text-align:center;text-decoration:none;">Go to Sign In</a>
                        </div>
                      </div>
                    `}).catch(s=>{const n=s.code==="auth/invalid-action-code"||s.code==="auth/expired-action-code"?"The verification link is invalid, expired, or has already been used.":s.message;a.innerHTML=`
                  <div class="pending-screen">
                    <div class="pending-card" style="max-width: 480px; text-align: center;">
                      <div class="pending-icon" style="font-size: 3rem; margin-bottom: 1rem;">❌</div>
                      <h2 style="margin-bottom:0.5rem;">Verification Failed</h2>
                      <p style="color:var(--error-400);font-size:var(--fs-sm);margin-bottom:2rem;">
                        ${n}
                      </p>
                      <a href="#/login" class="btn btn-secondary" style="width:100%;max-width:280px;display:inline-block;text-align:center;text-decoration:none;">Go to Sign In</a>
                    </div>
                  </div>
                `});return}if(!t){a.innerHTML=`
        <div class="pending-screen">
          <div class="pending-card" style="max-width: 480px;">
            <div class="pending-icon">📧</div>
            <h2 style="margin-bottom:0.5rem;">Verify Your Email</h2>
            <p style="color:var(--neutral-300);font-size:var(--fs-sm);margin-bottom:1.5rem;">
              A verification link has been sent to your email address. Please check your inbox (and spam folder) and click the link to verify your account.
            </p>
            <p style="color:var(--neutral-400);font-size:var(--fs-sm);margin-bottom:2rem;">
              Once verified, sign in to complete your registration. Your account will then need admin approval.
            </p>
            <a href="#/login" class="btn btn-primary" style="width:100%;max-width:280px;display:inline-block;text-align:center;text-decoration:none;">
              Go to Sign In
            </a>
          </div>
        </div>
      `;return}a.innerHTML=`
    <div class="pending-screen">
      <div class="pending-card" style="max-width: 480px;">
        <div class="pending-icon">📧</div>
        <h2 style="margin-bottom:0.5rem;">Verify Your Email</h2>
        <p style="color:var(--neutral-300);font-size:var(--fs-sm);margin-bottom:0.25rem;">
          We sent a verification link to:
        </p>
        <p style="color:var(--accent-400);font-size:var(--fs-base);font-weight:600;margin-bottom:1.5rem;word-break:break-all;">
          ${l}
        </p>
        <p style="color:var(--neutral-400);font-size:var(--fs-sm);margin-bottom:2rem;">
          Please check your inbox (and spam folder) and click the verification link before continuing.
        </p>
        <div style="display:flex;flex-direction:column;gap:0.75rem;align-items:center;">
          <button class="btn btn-primary" id="check-verified-btn" style="width:100%;max-width:280px;">
            ✅ I've Verified — Check Again
          </button>
          <button class="btn btn-secondary" id="resend-verify-btn" style="width:100%;max-width:280px;">
            📨 Resend Verification Email
          </button>
          <button class="btn btn-ghost" id="verify-logout-btn" style="width:100%;max-width:280px;margin-top:0.5rem;">
            Sign Out
          </button>
          <button class="btn btn-ghost" id="cancel-reg-btn" style="width:100%;max-width:280px;color:var(--error-400);font-size:var(--fs-sm);">
            ✕ Cancel Registration / Use Different Email
          </button>
        </div>
        <p id="resend-cooldown" style="color:var(--neutral-500);font-size:var(--fs-xs);margin-top:1rem;display:none;"></p>
      </div>
    </div>
  `;let c=null,r=0;document.getElementById("check-verified-btn").addEventListener("click",async()=>{const s=document.getElementById("check-verified-btn");s.disabled=!0,s.innerHTML='<span class="spinner"></span> Checking...';try{if(await t.reload(),t.emailVerified)try{const n=await ee(t);f.set("userProfile",n),f.set("role","pending"),y("Email verified! Your registration is now pending admin approval.","success"),E.navigate("/pending")}catch(n){console.warn("Promotion error (may already be promoted):",n.message),f.set("role","pending"),y("Email verified!","success"),E.navigate("/pending")}else y("Email not yet verified. Please check your inbox and click the link.","warning"),s.disabled=!1,s.textContent="✅ I've Verified — Check Again"}catch(n){y("Error checking status: "+n.message,"error"),s.disabled=!1,s.textContent="✅ I've Verified — Check Again"}}),document.getElementById("resend-verify-btn").addEventListener("click",async()=>{const s=document.getElementById("resend-verify-btn");if(!(r>0)){s.disabled=!0,s.innerHTML='<span class="spinner"></span> Sending...';try{await we(),y("Verification email resent! Check your inbox.","success"),i(s)}catch(n){n.code==="auth/too-many-requests"?(y("Too many requests. Please wait a few minutes.","error"),i(s)):(y("Failed to resend: "+n.message,"error"),s.disabled=!1,s.textContent="📨 Resend Verification Email")}}});function i(s){r=60;const n=document.getElementById("resend-cooldown");n.style.display="block",c=setInterval(()=>{r--,r<=0?(clearInterval(c),n.style.display="none",s.disabled=!1,s.textContent="📨 Resend Verification Email"):(n.textContent=`You can resend in ${r}s`,s.disabled=!0,s.textContent=`⏳ Wait ${r}s`)},1e3)}document.getElementById("verify-logout-btn").addEventListener("click",()=>{c&&clearInterval(c),ae()}),document.getElementById("cancel-reg-btn").addEventListener("click",async()=>{if(!await F("This will permanently delete your account and registration data. You can register again with the same or a different email. Continue?"))return;const n=document.getElementById("cancel-reg-btn");n.disabled=!0,n.innerHTML='<span class="spinner"></span> Cancelling...';try{c&&clearInterval(c),await ze(),y("Registration cancelled. You can register again with any email.","success"),E.navigate("/register")}catch(o){y("Failed to cancel: "+o.message,"error"),n.disabled=!1,n.textContent="✕ Cancel Registration / Use Different Email"}})}async function Fe(a){const e=f.get("role"),t=f.get("userProfile")?.fullName||"",l=e==="admin"?"Super Admin":"Instructor",c=e==="admin";a.innerHTML=`
    <div class="batch-select-page">
      <div style="text-align:center;animation:fadeInUp 0.5s ease;">
        <div style="font-size:3rem;margin-bottom:1rem;">⚛️</div>
        <h1 style="font-size:var(--fs-3xl);margin-bottom:0.5rem;">Welcome, ${t}</h1>
        <p style="color:var(--neutral-400);font-size:var(--fs-base);margin-bottom:0.5rem;">Logged in as <span class="badge badge-info">${l}</span></p>
        <p style="color:var(--neutral-500);font-size:var(--fs-sm);">Select an A/L Year batch to continue</p>
      </div>
      <div class="batch-cards" id="batch-cards">
        <div style="grid-column:1/-1;text-align:center;padding:2rem;">
          <span class="spinner"></span> Loading batches...
        </div>
      </div>
    </div>
  `;let r=[];try{r=(await g.collection("batches").get()).docs.map(n=>n.id).sort()}catch(s){console.warn("Failed to load batches from Firestore:",s)}if(r.length===0){r=["2026","2027","2028"];for(const s of r)try{await g.collection("batches").doc(s).set({createdAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:!0})}catch(n){console.warn("Could not initialize batch:",s,n)}}i(r);function i(s){const n=document.getElementById("batch-cards");n.innerHTML=s.map(d=>`
        <div class="batch-card" data-batch="${d}" style="position:relative;">
          <span class="batch-year">${d}</span>
          <span class="batch-label">A/L Batch</span>
          ${c?`<button class="btn btn-ghost btn-sm delete-batch" data-batch="${d}" style="position:absolute;top:8px;right:8px;font-size:0.75rem;padding:4px 8px;opacity:0.6;" title="Delete this batch">🗑️</button>`:""}
        </div>
      `).join("")+(c?`
        <div class="batch-card" id="add-batch-card" style="border:2px dashed var(--glass-border);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:0.7;">
          <span style="font-size:2rem;">➕</span>
          <span class="batch-label" style="margin-top:0.5rem;">Create New Batch</span>
        </div>
      `:""),n.querySelectorAll(".batch-card:not(#add-batch-card)").forEach(d=>{d.addEventListener("click",u=>{if(u.target.closest(".delete-batch"))return;const p=d.dataset.batch;f.set("selectedBatch",p),localStorage.setItem("selectedBatch",p);const v=e==="admin"?"/admin/dashboard":"/teacher/dashboard";E.navigate(v)})}),n.querySelectorAll(".delete-batch").forEach(d=>{d.addEventListener("click",async u=>{u.stopPropagation();const p=d.dataset.batch;if(await F(`Delete A/L ${p} batch and ALL its data (including all registered students)? This cannot be undone!`)){const v=await Ae("Please enter your admin password to confirm batch deletion.");if(!v)return;try{const m=f.get("user"),b=firebase.auth.EmailAuthProvider.credential(m.email,v);await m.reauthenticateWithCredential(b)}catch{y("Incorrect password. Batch deletion cancelled.","error");return}try{d.innerHTML='<span class="spinner"></span>',d.disabled=!0;const m=await g.collection("users").where("alYear","==",p).get();if(m.docs.length>0)for(let w=0;w<m.docs.length;w+=500){const x=m.docs.slice(w,w+500),h=g.batch();x.forEach(k=>h.delete(k.ref)),await h.commit()}const b=["tests","homework","videos","articles","doubts","settings"];for(const w of b){const x=await g.collection("batches").doc(p).collection(w).get();if(x.docs.length>0)for(let h=0;h<x.docs.length;h+=500){const k=x.docs.slice(h,h+500),$=g.batch();k.forEach(C=>$.delete(C.ref)),await $.commit()}}await g.collection("batches").doc(p).delete(),r=r.filter(w=>w!==p),i(r),y(`A/L ${p} batch and all its students/data deleted`,"success")}catch(m){y("Failed to delete: "+m.message,"error")}}})});const o=document.getElementById("add-batch-card");o&&o.addEventListener("click",async()=>{const d=prompt("Enter A/L Year (e.g., 2029):");if(!d||!/^\d{4}$/.test(d.trim())){d!==null&&y("Please enter a valid 4-digit year","error");return}const u=d.trim();if(r.includes(u)){y(`Batch ${u} already exists`,"warning");return}try{await g.collection("batches").doc(u).set({createdAt:firebase.firestore.FieldValue.serverTimestamp()}),r.push(u),r.sort(),i(r),y(`A/L ${u} batch created!`,"success")}catch(p){y("Failed to create: "+p.message,"error")}})}}function _e(a){a.innerHTML=`
    <div class="pending-screen">
      <div class="pending-card">
        <div class="pending-icon">⏳</div>
        <h2 style="margin-bottom:0.5rem;">Registration Pending</h2>
        <p style="color:var(--neutral-400);font-size:var(--fs-sm);margin-bottom:1.5rem;">
          Your account is awaiting approval from the admin. You'll be able to access the platform once approved.
        </p>
        <p style="color:var(--neutral-500);font-size:var(--fs-xs);margin-bottom:2rem;">
          Please contact your teacher if you haven't been approved yet.
        </p>
        <button class="btn btn-secondary" id="pending-logout">Sign Out</button>
      </div>
    </div>
  `,document.getElementById("pending-logout").addEventListener("click",ae)}function Ve(a){const t=f.get("userProfile")?.bannedReason;a.innerHTML=`
    <div class="pending-screen">
      <div class="pending-card" style="max-width: 480px;">
        <div class="pending-icon">🚫</div>
        <h2 style="margin-bottom:0.5rem;color:var(--error-400);">Account Suspended</h2>
        <p style="color:var(--neutral-300);font-size:var(--fs-sm);margin-bottom:1rem;">
          Your account has been temporarily suspended by the administrator.
        </p>
        ${t?`
        <div style="background:var(--glass-bg);border:1px solid var(--glass-border);border-radius:var(--radius-md);padding:1rem;margin-bottom:1.5rem;">
          <p style="font-size:var(--fs-xs);color:var(--neutral-500);margin-bottom:0.25rem;">Reason</p>
          <p style="font-size:var(--fs-sm);color:var(--neutral-300);">${t}</p>
        </div>
        `:""}
        <p style="color:var(--neutral-500);font-size:var(--fs-xs);margin-bottom:2rem;">
          Please contact your instructor or admin for more details.
        </p>
        <button class="btn btn-secondary" id="banned-logout">Sign Out</button>
      </div>
    </div>
  `,document.getElementById("banned-logout").addEventListener("click",ae)}const Oe=[{section:"Overview",items:[{icon:"📊",label:"Dashboard",path:"/admin/dashboard"}]},{section:"Management",items:[{icon:"👥",label:"Students",path:"/admin/students"},{icon:"👨‍🏫",label:"Instructors",path:"/admin/instructors"}]},{section:"Academics",items:[{icon:"📝",label:"Tests & Marks",path:"/admin/tests"},{icon:"📑",label:"Exam Types",path:"/admin/exam-types"},{icon:"🏆",label:"Rankings",path:"/admin/rankings"},{icon:"📚",label:"Homework",path:"/admin/homework"}]},{section:"Content",items:[{icon:"🎬",label:"Video Lessons",path:"/admin/videos"},{icon:"📰",label:"Articles",path:"/admin/articles"},{icon:"📁",label:"Course Materials",path:"/admin/materials"},{icon:"❓",label:"Q&A Oversight",path:"/admin/qa"},{icon:"📢",label:"Flyers",path:"/admin/flyers"},{icon:"📞",label:"Contact Board",path:"/admin/contact"}]},{section:"System",items:[{icon:"⚙️",label:"Settings",path:"/admin/settings"}]}],Z=[{section:"Overview",items:[{icon:"📊",label:"Dashboard",path:"/teacher/dashboard"}]},{section:"Students",items:[{icon:"👥",label:"Student Approvals",path:"/teacher/students"},{icon:"📚",label:"Homework",path:"/teacher/homework"},{icon:"📁",label:"Course Materials",path:"/teacher/materials"}]},{section:"Support",items:[{icon:"❓",label:"Doubt Inbox",path:"/teacher/doubts"}]}],Ye=[{section:"Overview",items:[{icon:"🏠",label:"Dashboard",path:"/student/dashboard"},{icon:"👤",label:"My Profile",path:"/student/profile"}]},{section:"Academics",items:[{icon:"📝",label:"My Marks",path:"/student/marks"},{icon:"🏆",label:"Leaderboard",path:"/student/leaderboard"},{icon:"📚",label:"Homework",path:"/student/homework"}]},{section:"Resources",items:[{icon:"🎬",label:"Video Lessons",path:"/student/videos"},{icon:"📰",label:"Articles",path:"/student/articles"},{icon:"📁",label:"Course Materials",path:"/student/materials"}]},{section:"Support",items:[{icon:"❓",label:"Ask a Doubt",path:"/student/doubts"},{icon:"📞",label:"Contact",path:"/student/contact"}]}];function Xe(a){return a==="admin"?Oe:a==="sub-teacher"||a==="instructor"?f.get("userProfile")?.canEditMarks?[Z[0],Z[1],{section:"Academics",items:[{icon:"📝",label:"Tests & Marks",path:"/admin/tests"}]},Z[2]]:Z:Ye}function Qe(){const a=f.get("role"),e=Xe(a),t=E.getCurrentPath(),l=f.get("sidebarCollapsed");let c="";e.forEach(i=>{c+=`<div class="nav-section">
      <div class="nav-section-title">${i.section}</div>
      ${i.items.map(s=>`
        <div class="nav-item ${t===s.path?"active":""}" data-path="${s.path}">
          <span class="nav-icon">${s.icon}</span>
          <span class="nav-text">${s.label}</span>
        </div>
      `).join("")}
    </div>`});const r=a==="admin"?"Super Admin":a==="sub-teacher"||a==="instructor"?"Instructor":"Student";return`
    <aside class="sidebar ${l?"collapsed":""}" id="sidebar">
      <div class="sidebar-header">
        <div class="sidebar-logo">⚛️</div>
        <span class="sidebar-brand">My Physics</span>
      </div>
      <nav class="sidebar-nav">${c}</nav>
      <div class="sidebar-footer">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;padding:0 4px;">
          <div class="user-avatar" style="width:32px;height:32px;font-size:0.7rem;">
            ${f.get("userProfile")?.profilePhotoUrl?`<img src="${f.get("userProfile").profilePhotoUrl}" alt="">`:q(f.get("userProfile")?.fullName)}
          </div>
          <div class="nav-text" style="overflow:hidden;">
            <div style="font-size:0.8rem;font-weight:600;color:var(--white);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${f.get("userProfile")?.fullName||""}</div>
            <div style="font-size:0.65rem;color:var(--neutral-500);">${r}</div>
          </div>
        </div>
        <div class="nav-text" style="display:flex;flex-direction:column;gap:4px;margin-bottom:8px;">
          ${a==="admin"||a==="sub-teacher"||a==="instructor"?'<button class="btn btn-ghost btn-sm" id="sidebar-switch-batch" style="width:100%;justify-content:flex-start;font-size:0.75rem;">🔄 Switch Batch</button>':""}
          <button class="btn btn-ghost btn-sm" id="sidebar-logout-btn" style="width:100%;justify-content:flex-start;font-size:0.75rem;color:var(--error-400);">🚪 Sign Out</button>
        </div>
        <button class="sidebar-toggle" id="sidebar-toggle" title="Toggle sidebar">☰</button>
      </div>
    </aside>
    <div class="sidebar-backdrop" id="sidebar-backdrop"></div>
  `}function We(a=""){const e=f.get("role"),t=f.get("selectedBatch"),l=f.get("sidebarCollapsed"),c=e==="admin"||e==="sub-teacher"||e==="instructor"?`
    <div class="batch-selector">
      <span>📅 A/L Year:</span>
      <select id="batch-selector">
        <option value="${t}" selected>${t}</option>
      </select>
    </div>
  `:"";return`
    <header class="topbar ${l?"expanded":""}" id="topbar">
      <div class="topbar-left">
        <button class="mobile-menu-btn" id="mobile-menu-btn">☰</button>
        <h2 class="topbar-title">${a}</h2>
      </div>
      <div class="topbar-right">
        ${c}
      </div>
    </header>
  `}function M(a,e){return`
    ${Qe()}
    ${We(a)}
    <main class="main-content ${f.get("sidebarCollapsed")?"expanded":""}">
      <div class="page-wrapper">${e}</div>
    </main>
  `}function T(){document.querySelectorAll(".nav-item").forEach(i=>{i.addEventListener("click",()=>{E.navigate(i.dataset.path),document.getElementById("sidebar")?.classList.remove("mobile-open"),document.getElementById("sidebar-backdrop")?.classList.remove("visible")})});const a=document.getElementById("sidebar-toggle");a&&a.addEventListener("click",()=>{const i=!f.get("sidebarCollapsed");f.set("sidebarCollapsed",i),document.getElementById("sidebar")?.classList.toggle("collapsed",i),document.getElementById("topbar")?.classList.toggle("expanded",i),document.querySelector(".main-content")?.classList.toggle("expanded",i)});const e=document.getElementById("mobile-menu-btn");e&&e.addEventListener("click",()=>{document.getElementById("sidebar")?.classList.add("mobile-open"),document.getElementById("sidebar-backdrop")?.classList.add("visible")});const t=document.getElementById("sidebar-backdrop");t&&t.addEventListener("click",()=>{document.getElementById("sidebar")?.classList.remove("mobile-open"),t.classList.remove("visible")});const l=document.getElementById("batch-selector");l&&(g.collection("batches").get().then(i=>{const s=f.get("selectedBatch"),n=i.docs.map(o=>o.id).sort();l.innerHTML=n.map(o=>`<option value="${o}" ${o===s?"selected":""}>${o}</option>`).join("")}).catch(i=>console.error("Failed to load batch options for topbar",i)),l.addEventListener("change",i=>{f.set("selectedBatch",i.target.value),localStorage.setItem("selectedBatch",i.target.value),E.resolve()}));const c=document.getElementById("sidebar-switch-batch");c&&c.addEventListener("click",()=>{document.getElementById("sidebar")?.classList.remove("mobile-open"),document.getElementById("sidebar-backdrop")?.classList.remove("visible"),E.navigate("/batch-select")});const r=document.getElementById("sidebar-logout-btn");r&&r.addEventListener("click",ae)}async function Ge(a){const e=f.get("selectedBatch");a.innerHTML=M("Dashboard",`
    <div class="page-header">
      <div>
        <h1>📊 Dashboard</h1>
        <p class="page-header-subtitle">Overview for A/L ${e} Batch</p>
      </div>
    </div>
    <div class="grid-4 mb-8" id="stat-cards">
      <div class="stat-card"><div class="stat-icon purple">👥</div><div><div class="stat-value" id="stat-students">—</div><div class="stat-label">Total Students</div></div></div>
      <div class="stat-card"><div class="stat-icon orange">⏳</div><div><div class="stat-value" id="stat-pending">—</div><div class="stat-label">Pending Approvals</div></div></div>
      <div class="stat-card"><div class="stat-icon cyan">📝</div><div><div class="stat-value" id="stat-tests">—</div><div class="stat-label">Active Tests</div></div></div>
      <div class="stat-card"><div class="stat-icon green">❓</div><div><div class="stat-value" id="stat-doubts">—</div><div class="stat-label">Open Doubts</div></div></div>
    </div>
    <div class="grid-2">
      <div class="card">
        <h4 style="margin-bottom:1rem;">📋 Recent Registrations</h4>
        <div id="recent-students">
          <div class="skeleton skeleton-text"></div>
          <div class="skeleton skeleton-text" style="width:80%"></div>
          <div class="skeleton skeleton-text" style="width:60%"></div>
        </div>
      </div>
      <div class="card">
        <h4 style="margin-bottom:1rem;">❓ Recent Doubts</h4>
        <div id="recent-doubts">
          <div class="skeleton skeleton-text"></div>
          <div class="skeleton skeleton-text" style="width:80%"></div>
          <div class="skeleton skeleton-text" style="width:60%"></div>
        </div>
      </div>
    </div>
  `),T(),Je(e)}async function Je(a){try{const t=(await g.collection("users").where("role","==","student").where("alYear","==",a).get()).docs.map(v=>({...v.data(),uid:v.id})),l=t.filter(v=>v.status==="approved"),c=t.filter(v=>v.status==="pending");document.getElementById("stat-students").textContent=l.length,document.getElementById("stat-pending").textContent=c.length;const r=await g.collection("batches").doc(a).collection("tests").get();document.getElementById("stat-tests").textContent=r.size;const i=await g.collection("batches").doc(a).collection("doubts").where("status","==","open").get();document.getElementById("stat-doubts").textContent=i.size;const s=t.filter(v=>v.createdAt).sort((v,m)=>{const b=v.createdAt?.toMillis?v.createdAt.toMillis():0;return(m.createdAt?.toMillis?m.createdAt.toMillis():0)-b}).slice(0,5),n=document.getElementById("recent-students");s.length===0?n.innerHTML='<div class="empty-state" style="padding:1rem;"><p class="text-muted" style="font-size:var(--fs-sm);">No students yet</p></div>':n.innerHTML=s.map(v=>{const m=v.status==="approved"?"badge-success":v.status==="pending"?"badge-warning":"badge-error";return`<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--glass-border);">
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="user-avatar" style="width:32px;height:32px;font-size:0.65rem;">
              ${(v.fullName||"?")[0]}
            </div>
            <div>
              <div style="font-size:var(--fs-sm);font-weight:500;">${v.fullName}</div>
              <div style="font-size:var(--fs-xs);color:var(--neutral-500);">${v.registrationNo||""} · ${v.stream||""}</div>
            </div>
          </div>
          <span class="badge ${m}">${v.status}</span>
        </div>`}).join("");const u=(await g.collection("batches").doc(a).collection("doubts").get()).docs.map(v=>v.data()).filter(v=>v.createdAt).sort((v,m)=>{const b=v.createdAt?.toMillis?v.createdAt.toMillis():0;return(m.createdAt?.toMillis?m.createdAt.toMillis():0)-b}).slice(0,5),p=document.getElementById("recent-doubts");u.length===0?p.innerHTML='<div class="empty-state" style="padding:1rem;"><p class="text-muted" style="font-size:var(--fs-sm);">No doubts yet</p></div>':p.innerHTML=u.map(v=>{const m=v.status==="open"?"badge-warning":"badge-success";return`<div style="padding:8px 0;border-bottom:1px solid var(--glass-border);">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:var(--fs-sm);font-weight:500;">${v.studentName||"Student"}</span>
            <span class="badge ${m}">${v.status}</span>
          </div>
          <p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${v.text||""}</p>
        </div>`}).join("")}catch(e){console.error("Dashboard load error:",e);const t=e.message?.includes("permission")||e.code==="permission-denied";document.getElementById("stat-students").textContent="0",document.getElementById("stat-pending").textContent="0",document.getElementById("stat-tests").textContent="0",document.getElementById("stat-doubts").textContent="0";const l=document.getElementById("recent-students"),c=document.getElementById("recent-doubts");if(t){const r=`<div style="padding:1rem;background:rgba(255,107,107,0.1);border:1px solid rgba(255,107,107,0.3);border-radius:var(--radius-md);font-size:var(--fs-sm);color:var(--error-400);">
              ⚠️ <strong>Access Denied.</strong><br>
              <span style="color:var(--neutral-400);">You do not have permission to view this data or your session has expired.</span>
            </div>`;l&&(l.innerHTML=r),c&&(c.innerHTML=r)}else l&&(l.innerHTML='<p class="text-muted" style="font-size:var(--fs-sm);">Failed to load data</p>'),c&&(c.innerHTML='<p class="text-muted" style="font-size:var(--fs-sm);">Failed to load data</p>')}}async function Ke(a){const e=f.get("selectedBatch");a.innerHTML=M("Students",`
    <div class="page-header">
      <div>
        <h1>👥 Student Management</h1>
        <p class="page-header-subtitle">A/L ${e} Batch</p>
      </div>
    </div>
    <div class="tabs mb-6" id="student-tabs">
      <button class="tab active" data-tab="approved">✅ Approved</button>
      <button class="tab" data-tab="pending">⏳ Pending</button>
      <button class="tab" data-tab="rejected">❌ Rejected</button>
    </div>
    <div style="display:flex;align-items:center;gap:1rem;margin-bottom:1.5rem;flex-wrap:wrap;">
      <div class="search-bar" style="flex:1;min-width:200px;">
        <span class="search-icon">🔍</span>
        <input type="text" placeholder="Search by name, registration no, or NIC..." id="student-search" />
      </div>
      <select class="form-select" id="filter-stream" style="width:auto;min-width:140px;">
        <option value="">All Streams</option>
        <option value="Mathematics">Mathematics</option>
        <option value="Biology">Biology</option>
      </select>
      <select class="form-select" id="filter-district" style="width:auto;min-width:160px;">
        <option value="">All Districts</option>
        <option value="Matara">Matara</option>
        <option value="Hambantota/Tangalle">Hambantota/Tangalle</option>
      </select>
    </div>
    <div class="table-container">
      <table class="data-table" id="students-table">
        <thead>
          <tr>
            <th>Student</th>
            <th>Reg. No</th>
            <th>Stream</th>
            <th>District</th>
            <th>School</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody id="students-tbody">
          <tr><td colspan="7" style="text-align:center;padding:2rem;"><div class="skeleton skeleton-text" style="width:200px;margin:0 auto;"></div></td></tr>
        </tbody>
      </table>
    </div>
    <div id="student-modal-container"></div>
  `),T();let t=[],l="approved";async function c(){try{t=(await g.collection("users").where("role","==","student").where("alYear","==",e).get()).docs.map(d=>({uid:d.id,...d.data()})),r()}catch(o){console.error("Students load error:",o);const d=o.message?.includes("permission"),u=document.getElementById("students-tbody");u.innerHTML=`<tr><td colspan="7"><div style="padding:2rem;text-align:center;">
              <div style="font-size:2rem;margin-bottom:0.5rem;">${d?"🔒":"❌"}</div>
              <div style="font-size:var(--fs-sm);color:var(--error-400);font-weight:600;">${d?"Firestore Permission Denied":"Failed to load students"}</div>
              ${d?'<p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-top:0.5rem;">Go to Firebase Console → Firestore → Rules → set <code>allow read, write: if true;</code> → Publish</p>':""}
            </div></td></tr>`}}function r(){const o=document.getElementById("student-search")?.value?.toLowerCase()||"",d=document.getElementById("filter-stream")?.value||"",u=document.getElementById("filter-district")?.value||"";let p=t.filter(m=>m.status===l);o&&(p=p.filter(m=>(m.fullName||"").toLowerCase().includes(o)||(m.registrationNo||"").toLowerCase().includes(o)||(m.nic||"").toLowerCase().includes(o))),d&&(p=p.filter(m=>m.stream===d)),u&&(p=p.filter(m=>m.district===u));const v=document.getElementById("students-tbody");if(p.length===0){v.innerHTML='<tr><td colspan="7"><div class="empty-state"><div class="empty-state-icon">📭</div><div class="empty-state-title">No students found</div></div></td></tr>';return}v.innerHTML=p.map(m=>{const b=m.status==="approved"?"badge-success":m.status==="pending"?"badge-warning":"badge-error";return`<tr>
        <td>
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="user-avatar" style="width:36px;height:36px;font-size:0.7rem;">
              ${m.profilePhotoUrl?`<img src="${m.profilePhotoUrl}">`:q(m.fullName)}
            </div>
            <div>
              <div style="font-weight:500;display:flex;align-items:center;gap:6px;">
                ${m.fullName}
                ${m.banned?'<span class="badge badge-error" style="font-size:0.6rem;padding:2px 6px;">Banned</span>':""}
              </div>
              <div style="font-size:var(--fs-xs);color:var(--neutral-500);">${m.email}</div>
            </div>
          </div>
        </td>
        <td><span style="font-family:monospace;color:var(--cyan-400);">${m.registrationNo||"—"}</span></td>
        <td>${m.stream||"—"}</td>
        <td>${m.district||"—"}</td>
        <td>${m.school||"—"}</td>
        <td><span class="badge ${b}">${m.status}</span></td>
        <td>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-ghost btn-sm view-student" data-uid="${m.uid}" title="View Details">👁️</button>
            ${m.status==="pending"?`
              <button class="btn btn-sm btn-success approve-student" data-uid="${m.uid}" title="Approve">✓</button>
              <button class="btn btn-sm btn-danger reject-student" data-uid="${m.uid}" title="Reject">✕</button>
            `:""}
            ${m.status==="rejected"?`<button class="btn btn-sm btn-success approve-student" data-uid="${m.uid}" title="Approve">✓</button>`:""}
            ${m.status==="approved"?`
              <button class="btn btn-sm ${m.banned?"btn-success":"btn-warning"} toggle-ban" data-uid="${m.uid}" data-banned="${!!m.banned}" title="${m.banned?"Unban":"Ban"}">${m.banned?"🔓":"🔒"}</button>
            `:""}
            <button class="btn btn-ghost btn-sm delete-student" data-uid="${m.uid}" title="Delete">🗑️</button>
          </div>
        </td>
      </tr>`}).join(""),v.querySelectorAll(".approve-student").forEach(m=>{m.addEventListener("click",async()=>{await g.collection("users").doc(m.dataset.uid).update({status:"approved"}),y("Student approved","success");const b=t.find(w=>w.uid===m.dataset.uid);b&&(b.status="approved"),r()})}),v.querySelectorAll(".reject-student").forEach(m=>{m.addEventListener("click",async()=>{await g.collection("users").doc(m.dataset.uid).update({status:"rejected"}),y("Student rejected","warning");const b=t.find(w=>w.uid===m.dataset.uid);b&&(b.status="rejected"),r()})}),v.querySelectorAll(".delete-student").forEach(m=>{m.addEventListener("click",async()=>{if(await F("This will permanently delete this student profile and all related data. Their Firebase Authentication account must be deleted manually from the Firebase Console. Continue?")){const b=m.dataset.uid,x=t.find(h=>h.uid===b)?.alYear;m.disabled=!0,m.innerHTML='<span class="spinner"></span>';try{if(x){const h=g.collection("batches").doc(x),k=await h.collection("tests").get();for(const I of k.docs){const B=await I.ref.collection("marks").doc(b).get();B.exists&&await B.ref.delete()}const $=await h.collection("homework").get();for(const I of $.docs){const B=await I.ref.collection("completions").doc(b).get();B.exists&&await B.ref.delete()}const C=await h.collection("doubts").where("studentUid","==",b).get();for(const I of C.docs){const B=await I.ref.collection("replies").get();for(const A of B.docs)await A.ref.delete();await I.ref.delete()}}await g.collection("users").doc(b).delete(),y("Student profile and data deleted. Auth account remains.","success"),t=t.filter(h=>h.uid!==b),r()}catch(h){console.error("Delete student error:",h),y("Error deleting: "+h.message,"error"),m.disabled=!1,m.textContent="🗑️"}}})}),v.querySelectorAll(".view-student").forEach(m=>{m.addEventListener("click",()=>i(m.dataset.uid))}),v.querySelectorAll(".toggle-ban").forEach(m=>{m.addEventListener("click",async()=>{const b=m.dataset.uid,w=m.dataset.banned==="true",x=t.find(h=>h.uid===b);if(w){if(await F(`Unban ${x?.fullName||"this student"}? They will regain access to the platform.`)){m.disabled=!0,m.innerHTML='<span class="spinner"></span>';try{await g.collection("users").doc(b).update({banned:!1,bannedAt:firebase.firestore.FieldValue.delete(),bannedReason:firebase.firestore.FieldValue.delete()}),y("Student unbanned","success"),x&&(x.banned=!1,delete x.bannedAt,delete x.bannedReason),r()}catch(h){y("Failed: "+h.message,"error"),m.disabled=!1,m.textContent="🔓"}}}else s(b,x?.fullName||"this student")})})}function i(o){const d=t.find(m=>m.uid===o);if(!d)return;const u=document.getElementById("student-modal-container");u.innerHTML=`
      <div class="modal-overlay" id="student-modal-overlay">
        <div class="modal modal-lg">
          <div class="modal-header">
            <h3>Student Details</h3>
            <button class="modal-close" id="close-student-modal">✕</button>
          </div>
          <div class="modal-body">
            <div style="display:flex;gap:2rem;flex-wrap:wrap;">
              <div style="text-align:center;">
                ${d.profilePhotoUrl?`<img src="${d.profilePhotoUrl}" class="avatar avatar-xl" style="margin:0 auto 1rem;">`:`<div class="user-avatar" style="width:80px;height:80px;font-size:1.5rem;margin:0 auto 1rem;">${q(d.fullName)}</div>`}
                <h4>${d.fullName}</h4>
                <p style="color:var(--neutral-400);font-size:var(--fs-sm);">${d.email}</p>
              </div>
              <div style="flex:1;display:grid;grid-template-columns:repeat(2,1fr);gap:1rem;">
                ${[["Registration No",d.registrationNo],["A/L Year",d.alYear],["Stream",d.stream],["District",d.district],["NIC",d.nic],["School",d.school],["Hometown",d.hometown],["Guardian",d.guardianName],["Guardian Relation",d.guardianRelation],["Guardian Contact",d.guardianContact]].map(([m,b])=>`<div><div style="font-size:var(--fs-xs);color:var(--neutral-500);">${m}</div><div style="font-size:var(--fs-sm);font-weight:500;">${b||"—"}</div></div>`).join("")}
              </div>
            </div>
          </div>
          <div class="modal-footer">
            ${d.status==="pending"?`
              <button class="btn btn-success" id="modal-approve">✓ Approve</button>
              <button class="btn btn-danger" id="modal-reject">✕ Reject</button>
            `:""}
            <button class="btn btn-secondary" id="modal-close-2">Close</button>
          </div>
        </div>
      </div>
    `,document.getElementById("close-student-modal").onclick=()=>u.innerHTML="",document.getElementById("modal-close-2").onclick=()=>u.innerHTML="",document.getElementById("student-modal-overlay").onclick=m=>{m.target===m.currentTarget&&(u.innerHTML="")};const p=document.getElementById("modal-approve");p&&(p.onclick=async()=>{await g.collection("users").doc(o).update({status:"approved"}),d.status="approved",y("Student approved","success"),u.innerHTML="",r()});const v=document.getElementById("modal-reject");v&&(v.onclick=async()=>{await g.collection("users").doc(o).update({status:"rejected"}),d.status="rejected",y("Student rejected","warning"),u.innerHTML="",r()})}function s(o,d){const u=document.getElementById("student-modal-container");u.innerHTML=`
      <div class="modal-overlay" id="ban-modal-overlay">
        <div class="modal" style="max-width:440px;">
          <div class="modal-header">
            <h3>🔒 Ban Student</h3>
            <button class="modal-close" id="close-ban-modal">✕</button>
          </div>
          <div class="modal-body" style="padding:1.5rem;">
            <p style="font-size:var(--fs-sm);color:var(--neutral-300);margin-bottom:1rem;">
              Temporarily ban <strong>${d}</strong>? They will be unable to log in until unbanned.
            </p>
            <div class="form-group mb-4">
              <label class="form-label">Reason (optional)</label>
              <textarea class="form-input" id="ban-reason" rows="3" placeholder="e.g. Unpaid fees, misconduct..." style="resize:vertical;"></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-ban">Cancel</button>
            <button class="btn btn-danger" id="confirm-ban">🔒 Ban Student</button>
          </div>
        </div>
      </div>
    `,document.getElementById("close-ban-modal").onclick=()=>u.innerHTML="",document.getElementById("cancel-ban").onclick=()=>u.innerHTML="",document.getElementById("ban-modal-overlay").onclick=p=>{p.target===p.currentTarget&&(u.innerHTML="")},document.getElementById("confirm-ban").addEventListener("click",async()=>{const p=document.getElementById("confirm-ban"),v=document.getElementById("ban-reason").value.trim();p.disabled=!0,p.innerHTML='<span class="spinner"></span> Banning...';try{const m={banned:!0,bannedAt:firebase.firestore.FieldValue.serverTimestamp()};v&&(m.bannedReason=v),await g.collection("users").doc(o).update(m),y(`${d} has been banned`,"warning");const b=t.find(w=>w.uid===o);b&&(b.banned=!0,b.bannedReason=v||""),u.innerHTML="",r()}catch(m){y("Failed to ban: "+m.message,"error"),p.disabled=!1,p.textContent="🔒 Ban Student"}})}document.querySelectorAll("#student-tabs .tab").forEach(o=>{o.addEventListener("click",()=>{document.querySelectorAll("#student-tabs .tab").forEach(d=>d.classList.remove("active")),o.classList.add("active"),l=o.dataset.tab,r()})});const n=he(r,300);document.getElementById("student-search").addEventListener("input",n),document.getElementById("filter-stream").addEventListener("change",r),document.getElementById("filter-district").addEventListener("change",r),await c()}async function Ze(a){a.innerHTML=M("Instructors",`
    <div class="page-header">
      <div>
        <h1>👨‍🏫 Instructor Management</h1>
        <p class="page-header-subtitle">Only the Super Admin can register instructors</p>
      </div>
      <button class="btn btn-primary" id="add-teacher-btn">+ Add Instructor</button>
    </div>
    <div class="table-container">
      <table class="data-table">
        <thead>
          <tr><th>Name</th><th>Email</th><th>Marks Access</th><th>Joined</th><th>Actions</th></tr>
        </thead>
        <tbody id="teachers-tbody">
          <tr><td colspan="5" style="text-align:center;padding:2rem;"><div class="skeleton skeleton-text" style="width:200px;margin:0 auto;"></div></td></tr>
        </tbody>
      </table>
    </div>
    <div id="teacher-modal-container"></div>
  `),T();let e=[];async function t(){try{e=(await g.collection("users").where("role","in",["sub-teacher","instructor"]).get()).docs.map(r=>({uid:r.id,...r.data()})),l()}catch(c){console.error("Instructors load error:",c);const r=c.message?.includes("permission");document.getElementById("teachers-tbody").innerHTML=`<tr><td colspan="5"><div style="padding:2rem;text-align:center;">
              <div style="font-size:2rem;margin-bottom:0.5rem;">${r?"🔒":"❌"}</div>
              <div style="font-size:var(--fs-sm);color:var(--error-400);font-weight:600;">${r?"Firestore Permission Denied":"Failed to load data"}</div>
              ${r?'<p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-top:0.5rem;">Access Denied. Ensure your session is valid.</p>':""}
            </div></td></tr>`}}function l(){const c=document.getElementById("teachers-tbody");if(e.length===0){c.innerHTML='<tr><td colspan="5"><div class="empty-state"><div class="empty-state-icon">👨‍🏫</div><div class="empty-state-title">No instructors yet</div><div class="empty-state-text">Click "+ Add Instructor" to register one</div></div></td></tr>';return}c.innerHTML=e.map(r=>`
      <tr>
        <td><div style="display:flex;align-items:center;gap:10px;">
          <div class="user-avatar" style="width:36px;height:36px;font-size:0.7rem;">${q(r.fullName)}</div>
          <span style="font-weight:500;">${r.fullName}</span>
        </div></td>
        <td style="color:var(--neutral-400);">${r.email}</td>
        <td>
          <button class="btn btn-sm ${r.canEditMarks?"btn-success":"btn-secondary"} toggle-marks" data-uid="${r.uid}" data-can-edit="${!!r.canEditMarks}">
            ${r.canEditMarks?"✅ Yes":"❌ No"}
          </button>
        </td>
        <td style="color:var(--neutral-400);font-size:var(--fs-sm);">${_(r.createdAt)}</td>
        <td><button class="btn btn-ghost btn-sm delete-teacher" data-uid="${r.uid}" title="Remove">🗑️</button></td>
      </tr>
    `).join(""),c.querySelectorAll(".delete-teacher").forEach(r=>{r.addEventListener("click",async()=>{if(await F("Remove this instructor? They will lose all access.")){const i=r.dataset.uid;r.disabled=!0,r.innerHTML='<span class="spinner"></span>';try{await g.collection("users").doc(i).delete(),y("Instructor removed from system","success"),e=e.filter(s=>s.uid!==i),l()}catch(s){console.error("Delete teacher error:",s),y("Error removing: "+s.message,"error"),r.disabled=!1,r.textContent="🗑️"}}})}),c.querySelectorAll(".toggle-marks").forEach(r=>{r.addEventListener("click",async()=>{const i=r.dataset.uid,s=r.dataset.canEdit==="true";r.disabled=!0,r.innerHTML='<span class="spinner"></span>';try{await g.collection("users").doc(i).update({canEditMarks:!s}),y(`Marks access ${s?"revoked":"granted"}`,"success");const n=e.find(o=>o.uid===i);n&&(n.canEditMarks=!s),l()}catch(n){y("Failed to update: "+n.message,"error"),r.disabled=!1,r.innerHTML=s?"✅ Yes":"❌ No"}})})}document.getElementById("add-teacher-btn").addEventListener("click",()=>{const c=document.getElementById("teacher-modal-container");c.innerHTML=`
      <div class="modal-overlay" id="teacher-modal-overlay">
        <div class="modal">
          <div class="modal-header">
            <h3>Register Instructor</h3>
            <button class="modal-close" id="close-teacher-modal">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group mb-4">
              <label class="form-label">Full Name</label>
              <input type="text" class="form-input" id="teacher-name" placeholder="Teacher's full name" required />
            </div>
            <div class="form-group mb-4">
              <label class="form-label">Email Address</label>
              <input type="email" class="form-input" id="teacher-email" placeholder="teacher@email.com" required />
            </div>
            <div class="form-group mb-4">
              <label class="form-label">Password</label>
              <input type="password" class="form-input" id="teacher-password" placeholder="Min 6 characters" required minlength="6" />
            </div>
            <div class="form-group mb-4" style="display:flex;align-items:center;gap:8px;">
              <input type="checkbox" id="teacher-can-edit-marks" style="width:16px;height:16px;accent-color:var(--primary-500);" />
              <label class="form-label" style="margin:0;cursor:pointer;" for="teacher-can-edit-marks">Can edit marks (access Tests & Marks)</label>
            </div>
            <div style="background:var(--warning-bg);border:1px solid rgba(245,158,11,0.2);border-radius:var(--radius-md);padding:0.75rem;margin-bottom:1rem;">
              <p style="font-size:var(--fs-xs);color:var(--warning-400);">⚠️ Important: Creating an instructor account will briefly sign you out. You will need to log back in.</p>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-teacher">Cancel</button>
            <button class="btn btn-primary" id="save-teacher">Register Teacher</button>
          </div>
        </div>
      </div>
    `,document.getElementById("close-teacher-modal").onclick=()=>c.innerHTML="",document.getElementById("cancel-teacher").onclick=()=>c.innerHTML="",document.getElementById("teacher-modal-overlay").onclick=r=>{r.target===r.currentTarget&&(c.innerHTML="")},document.getElementById("save-teacher").addEventListener("click",async()=>{const r=document.getElementById("teacher-name").value.trim(),i=document.getElementById("teacher-email").value.trim(),s=document.getElementById("teacher-password").value,n=document.getElementById("teacher-can-edit-marks").checked;if(!r||!i||s.length<6){y("Please fill all fields correctly","error");return}const o=document.getElementById("save-teacher");o.disabled=!0,o.innerHTML='<span class="spinner"></span> Creating...';try{const d=f.get("userProfile")?.email,u=await N.createUserWithEmailAndPassword(i,s);await g.collection("users").doc(u.user.uid).set({role:"instructor",status:"approved",email:i,fullName:r,canEditMarks:n,createdAt:firebase.firestore.FieldValue.serverTimestamp()}),y("Instructor registered! Please log back in.","success",5e3),c.innerHTML="",setTimeout(()=>{window.location.hash="#/login",window.location.reload()},1500)}catch(d){y(d.message,"error"),o.disabled=!1,o.textContent="Register Teacher"}})}),await t()}const V={async getActiveExamTypes(){return(await g.collection("examTypes").where("active","==",!0).orderBy("order","asc").get()).docs.map(e=>({id:e.id,...e.data()}))},async getAllExamTypes(){return(await g.collection("examTypes").orderBy("order","asc").get()).docs.map(e=>({id:e.id,...e.data()}))},async createExamType(a){const e=a.trim().toLowerCase();if(!e)throw new Error("Name cannot be empty.");const t=g.collection("examTypeReservations").doc(e),l=g.collection("examTypes").doc(),c=g.batch();return c.set(t,{typeId:l.id}),c.set(l,{name:a.trim(),canonicalName:e,active:!0,order:Date.now(),createdAt:firebase.firestore.FieldValue.serverTimestamp()}),await c.commit(),l.id},async renameExamType(a,e,t){const l=e.trim().toLowerCase(),c=t.trim().toLowerCase();if(!c)throw new Error("Name cannot be empty.");if(l===c){await g.collection("examTypes").doc(a).update({name:t.trim()});return}const r=g.collection("examTypeReservations").doc(c),i=g.collection("examTypeReservations").doc(l),s=g.collection("examTypes").doc(a),n=g.batch();n.set(r,{typeId:a}),n.update(s,{name:t.trim(),canonicalName:c}),n.delete(i),await n.commit()},async deactivateExamType(a){await g.collection("examTypes").doc(a).update({active:!1})},async activateExamType(a){await g.collection("examTypes").doc(a).update({active:!0})}},et=Object.freeze(Object.defineProperty({__proto__:null,ExamService:V},Symbol.toStringTag,{value:"Module"}));let W=[];async function tt(a){const e=f.get("selectedBatch");W=await V.getAllExamTypes();let t=W.length>0?W[0].id:"";a.innerHTML=M("Tests & Marks",`
    <div class="page-header">
      <div>
        <h1>📝 Tests & Marks</h1>
        <p class="page-header-subtitle">A/L ${e} Batch — Manage tests and upload marks</p>
      </div>
      <button class="btn btn-primary" id="create-test-btn">+ Create Test</button>
    </div>
    <div class="tabs mb-6" id="category-tabs" style="overflow-x: auto; white-space: nowrap;">
      ${W.map((u,p)=>`<button class="tab ${p===0?"active":""}" data-cat="${u.id}">${u.name} ${u.active?"":"(Inactive)"}</button>`).join("")}
    </div>
    <div id="tests-list">
      <div class="skeleton skeleton-card mb-4"></div>
    </div>
    <div id="test-modal-container"></div>
  `),T();let l=[],c=[];async function r(){try{c=(await g.collection("users").where("role","==","student").where("alYear","==",e).get()).docs.map(p=>({uid:p.id,...p.data()})).filter(p=>p.status==="approved")}catch(u){console.error("Load students error:",u)}}async function i(){try{l=(await g.collection("batches").doc(e).collection("tests").get()).docs.map(v=>({id:v.id,...v.data()})).filter(v=>v.typeId===t||v.category===t).sort((v,m)=>{const b=v.createdAt?.toMillis?v.createdAt.toMillis():0;return(m.createdAt?.toMillis?m.createdAt.toMillis():0)-b}),s()}catch(u){console.error("Load tests error:",u);const p=u.message?.includes("permission");document.getElementById("tests-list").innerHTML=`<div style="padding:2rem;text-align:center;">
              <div style="font-size:2rem;margin-bottom:0.5rem;">${p?"🔒":"❌"}</div>
              <div style="font-size:var(--fs-sm);color:var(--error-400);font-weight:600;">${p?"Firestore Permission Denied":"Failed to load tests"}</div>
              ${p?'<p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-top:0.5rem;">Access Denied. Ensure your session is valid.</p>':""}
            </div>`}}function s(){const u=document.getElementById("tests-list");if(l.length===0){u.innerHTML='<div class="empty-state"><div class="empty-state-icon">📝</div><div class="empty-state-title">No tests in this category</div><div class="empty-state-text">Create a test to get started</div></div>';return}u.innerHTML=l.map(p=>`
      <div class="card mb-4" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;">
        <div>
          <h4 style="display:flex;align-items:center;gap:8px;">
            ${p.name}
            ${p.locked?'<span class="badge badge-success">✅ Published</span>':'<span class="badge badge-error">🔒 Hidden</span>'}
          </h4>
          <p style="font-size:var(--fs-xs);color:var(--neutral-500);margin-top:4px;">
            Created ${_(p.createdAt)} · ${p.marksCount||0} marks entered
          </p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm download-template" data-id="${p.id}" data-name="${p.name}">⬇️ Template</button>
          <button class="btn btn-primary btn-sm upload-marks" data-id="${p.id}" data-name="${p.name}">⬆️ Upload Marks</button>
          <button class="btn btn-sm ${p.locked?"btn-secondary":"btn-success"} toggle-lock" data-id="${p.id}" data-locked="${p.locked}">
            ${p.locked?"🔒 Hide":"🔓 Publish"}
          </button>
          <button class="btn btn-ghost btn-sm view-marks-btn" data-id="${p.id}" data-name="${p.name}">👁️ Marks</button>
          <button class="btn btn-ghost btn-sm delete-test" data-id="${p.id}">🗑️</button>
        </div>
      </div>
    `).join(""),u.querySelectorAll(".download-template").forEach(p=>{p.addEventListener("click",()=>n(p.dataset.name))}),u.querySelectorAll(".upload-marks").forEach(p=>{p.addEventListener("click",()=>{const v=l.find(m=>m.id===p.dataset.id);v&&v.parts?window.location.hash=`#/admin/exam-import?testId=${v.id}`:o(p.dataset.id,p.dataset.name)})}),u.querySelectorAll(".toggle-lock").forEach(p=>{p.addEventListener("click",async()=>{const v=p.dataset.locked==="true";await g.collection("batches").doc(e).collection("tests").doc(p.dataset.id).update({locked:!v}),y(v?"Results hidden from students":"Results published — visible to students!","success"),i()})}),u.querySelectorAll(".view-marks-btn").forEach(p=>{p.addEventListener("click",()=>{const v=l.find(m=>m.id===p.dataset.id);v&&v.parts?window.location.hash=`#/admin/exam-analysis?testId=${v.id}`:d(p.dataset.id,p.dataset.name)})}),u.querySelectorAll(".delete-test").forEach(p=>{p.addEventListener("click",async()=>{await F("Delete this test and all its marks?")&&(await g.collection("batches").doc(e).collection("tests").doc(p.dataset.id).delete(),y("Test deleted","success"),i())})})}function n(u){if(c.length===0){y("No approved students in this batch","warning");return}const p=[["student_ID","Marks"],...c.map(b=>[b.registrationNo,""])],v=XLSX.utils.aoa_to_sheet(p);v["!cols"]=[{wch:20},{wch:12}];const m=XLSX.utils.book_new();XLSX.utils.book_append_sheet(m,v,"Marks"),XLSX.writeFile(m,`${u}_marks_template.xlsx`),y("Template downloaded","success")}function o(u,p){const v=document.getElementById("test-modal-container");v.innerHTML=`
      <div class="modal-overlay" id="upload-overlay">
        <div class="modal modal-lg">
          <div class="modal-header">
            <h3>Upload Marks — ${p}</h3>
            <button class="modal-close" id="close-upload">✕</button>
          </div>
          <div class="modal-body">
            <p style="font-size:var(--fs-sm);color:var(--neutral-400);margin-bottom:1rem;">
              Upload a 2-column Excel file: <strong>student_ID</strong> and <strong>Marks</strong>.
              Download the template first to get the correct student IDs.
            </p>
            <div class="file-dropzone" id="marks-dropzone">
              <div class="file-dropzone-icon">📊</div>
              <div class="file-dropzone-text">Drop your Excel file here or click to browse</div>
              <div class="file-dropzone-hint">.xlsx or .xls files only</div>
            </div>
            <input type="file" id="marks-file" accept=".xlsx,.xls" style="display:none" />
            <div id="marks-preview" style="display:none;margin-top:1rem;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">
                <h4>Preview</h4>
                <div id="marks-summary" style="font-size:var(--fs-sm);"></div>
              </div>
              <div class="table-container" style="max-height:300px;overflow-y:auto;">
                <table class="data-table" id="marks-preview-table"></table>
              </div>
            </div>
            <div id="upload-progress" style="display:none;margin-top:1rem;">
              <p style="font-size:var(--fs-sm);color:var(--neutral-300);margin-bottom:0.5rem;">Saving marks...</p>
              <div class="progress-bar"><div class="progress-fill" id="progress-fill" style="width:0%"></div></div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-upload">Cancel</button>
            <button class="btn btn-primary" id="confirm-upload" disabled>Confirm & Save</button>
          </div>
        </div>
      </div>
    `;const m=()=>v.innerHTML="";document.getElementById("close-upload").onclick=m,document.getElementById("cancel-upload").onclick=m,document.getElementById("upload-overlay").onclick=k=>{k.target===k.currentTarget&&m()};const b=document.getElementById("marks-dropzone"),w=document.getElementById("marks-file");let x=[];b.onclick=()=>w.click(),b.ondragover=k=>{k.preventDefault(),b.classList.add("dragover")},b.ondragleave=()=>b.classList.remove("dragover"),b.ondrop=k=>{k.preventDefault(),b.classList.remove("dragover"),h(k.dataTransfer.files[0])},w.onchange=k=>h(k.target.files[0]);function h(k){if(!k)return;const $=new FileReader;$.onload=C=>{try{const I=XLSX.read(C.target.result,{type:"array"}),B=I.Sheets[I.SheetNames[0]],R=XLSX.utils.sheet_to_json(B,{header:1}).slice(1).filter(S=>S[0]),j={};c.forEach(S=>{j[S.registrationNo]=S}),x=R.map(S=>{const ue=String(S[0]).trim(),ne=parseFloat(S[1]),ie=j[ue],Be=ie&&!isNaN(ne);return{studentId:ue,marks:isNaN(ne)?null:ne,valid:Be,studentUid:ie?.uid,studentName:ie?.fullName}}),b.style.display="none";const P=document.getElementById("marks-preview");P.style.display="block";const D=x.filter(S=>S.valid).length,O=x.filter(S=>!S.valid).length;document.getElementById("marks-summary").innerHTML=`
            <span class="badge badge-success">${D} valid</span>
            ${O>0?`<span class="badge badge-error" style="margin-left:4px;">${O} errors</span>`:""}
          `,document.getElementById("marks-preview-table").innerHTML=`
            <thead><tr><th>Student ID</th><th>Name</th><th>Marks</th><th>Status</th></tr></thead>
            <tbody>
              ${x.map(S=>`
                <tr style="${S.valid?"":"background:var(--error-bg);"}">
                  <td style="font-family:monospace;">${S.studentId}</td>
                  <td>${S.studentName||'<span style="color:var(--error-400);">Unknown ID</span>'}</td>
                  <td>${S.marks!==null?S.marks:'<span style="color:var(--error-400);">Invalid</span>'}</td>
                  <td>${S.valid?'<span class="badge badge-success">✓</span>':'<span class="badge badge-error">✕</span>'}</td>
                </tr>
              `).join("")}
            </tbody>
          `,document.getElementById("confirm-upload").disabled=D===0}catch(I){y("Failed to parse Excel file: "+I.message,"error")}},$.readAsArrayBuffer(k)}document.getElementById("confirm-upload").addEventListener("click",async()=>{const k=x.filter(I=>I.valid);if(k.length===0)return;const $=document.getElementById("confirm-upload");$.disabled=!0,$.innerHTML='<span class="spinner"></span> Saving...',document.getElementById("upload-progress").style.display="block";const C=document.getElementById("progress-fill");try{let B=0;for(let A=0;A<k.length;A+=500){const R=k.slice(A,A+500),j=g.batch();R.forEach(P=>{const D=g.collection("batches").doc(e).collection("tests").doc(u).collection("marks").doc(P.studentUid);j.set(D,{studentId:P.studentId,marks:P.marks,studentName:P.studentName})}),await j.commit(),B+=R.length,C.style.width=`${B/k.length*100}%`}await g.collection("batches").doc(e).collection("tests").doc(u).update({marksCount:k.length,locked:!1}),y(`${B} marks saved successfully!`,"success"),m(),i()}catch(I){y("Failed to save marks: "+I.message,"error"),$.disabled=!1,$.textContent="Confirm & Save"}})}async function d(u,p){const v=document.getElementById("test-modal-container");v.innerHTML=`
      <div class="modal-overlay" id="view-marks-overlay">
        <div class="modal modal-lg">
          <div class="modal-header">
            <h3>Marks — ${p}</h3>
            <button class="modal-close" id="close-view-marks">✕</button>
          </div>
          <div class="modal-body">
            <div class="table-container" style="max-height:400px;overflow-y:auto;">
              <table class="data-table">
                <thead><tr><th>#</th><th>Student ID</th><th>Name</th><th>Marks</th></tr></thead>
                <tbody id="view-marks-tbody"><tr><td colspan="4" style="text-align:center;padding:2rem;">Loading...</td></tr></tbody>
              </table>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="close-view-marks-2">Close</button>
          </div>
        </div>
      </div>
    `;const m=()=>v.innerHTML="";document.getElementById("close-view-marks").onclick=m,document.getElementById("close-view-marks-2").onclick=m,document.getElementById("view-marks-overlay").onclick=x=>{x.target===x.currentTarget&&m()};const w=(await g.collection("batches").doc(e).collection("tests").doc(u).collection("marks").get()).docs.map(x=>x.data()).sort((x,h)=>(h.marks||0)-(x.marks||0));document.getElementById("view-marks-tbody").innerHTML=w.length===0?'<tr><td colspan="4"><div class="empty-state" style="padding:1rem;"><p class="text-muted">No marks uploaded yet</p></div></td></tr>':w.map((x,h)=>`
        <tr>
          <td>${h+1}</td>
          <td style="font-family:monospace;color:var(--cyan-400);">${x.studentId}</td>
          <td>${x.studentName||"—"}</td>
          <td style="font-weight:600;color:var(--white);">${x.marks}</td>
        </tr>
      `).join("")}document.getElementById("create-test-btn").addEventListener("click",()=>{const u=document.getElementById("test-modal-container"),p=W.filter(m=>m.active);u.innerHTML=`
      <div class="modal-overlay" id="create-test-overlay">
        <div class="modal" style="max-width: 600px;">
          <div class="modal-header">
            <h3>Create New Test</h3>
            <button class="modal-close" id="close-create">✕</button>
          </div>
          <div class="modal-body" style="max-height: 70vh; overflow-y: auto;">
            <div class="form-group mb-4">
              <label class="form-label">Exam Type</label>
              <select class="form-select" id="new-test-category">
                ${p.map(m=>`<option value="${m.id}" ${m.id===t?"selected":""}>${m.name}</option>`).join("")}
              </select>
            </div>
            <div class="form-group mb-4">
              <label class="form-label">Test Name</label>
              <input type="text" class="form-input" id="new-test-name" placeholder="e.g., Main Test 01 — Mechanics" required />
            </div>
            
            <h4 style="margin-top: 1.5rem; margin-bottom: 0.5rem; border-bottom: 1px solid var(--neutral-800); padding-bottom: 0.5rem;">Exam Parts</h4>
            
            <!-- MCQ -->
            <div style="margin-bottom: 1rem;">
              <label style="display:flex;align-items:center;gap:8px;font-weight:600;margin-bottom:0.5rem;">
                <input type="checkbox" id="has-mcq" /> Multiple Choice (MCQ)
              </label>
              <div id="mcq-config" style="display:none; padding-left:1.5rem; gap:1rem; align-items:center;">
                <input type="number" id="mcq-max" class="form-input" placeholder="Max Marks (e.g. 50)" step="0.1" style="width:150px;" />
              </div>
            </div>

            <!-- Structured Essay -->
            <div style="margin-bottom: 1rem;">
              <label style="display:flex;align-items:center;gap:8px;font-weight:600;margin-bottom:0.5rem;">
                <input type="checkbox" id="has-se" /> Structured Essay
              </label>
              <div id="se-config" style="display:none; padding-left:1.5rem; display:grid; grid-template-columns:1fr 1fr; gap:0.5rem;">
                <input type="number" id="se-q1" class="form-input" placeholder="Q1 Max Marks" step="0.1" />
                <input type="number" id="se-q2" class="form-input" placeholder="Q2 Max Marks" step="0.1" />
                <input type="number" id="se-q3" class="form-input" placeholder="Q3 Max Marks" step="0.1" />
                <input type="number" id="se-q4" class="form-input" placeholder="Q4 Max Marks" step="0.1" />
              </div>
            </div>

            <!-- Essay -->
            <div style="margin-bottom: 1rem;">
              <label style="display:flex;align-items:center;gap:8px;font-weight:600;margin-bottom:0.5rem;">
                <input type="checkbox" id="has-essay" /> Essay
              </label>
              <div id="essay-config" style="display:none; padding-left:1.5rem;">
                <div style="margin-bottom:0.5rem;">
                  <label class="form-label" style="font-size:0.8rem;">Questions to select (optional):</label>
                  <input type="number" id="essay-select" class="form-input" placeholder="e.g. 2" step="1" style="width:120px;" />
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.5rem;">
                  <input type="number" id="essay-q5" class="form-input" placeholder="Q5 Max Marks" step="0.1" />
                  <input type="number" id="essay-q6" class="form-input" placeholder="Q6 Max Marks" step="0.1" />
                  <input type="number" id="essay-q7" class="form-input" placeholder="Q7 Max Marks" step="0.1" />
                  <input type="number" id="essay-q8" class="form-input" placeholder="Q8 Max Marks" step="0.1" />
                  <input type="number" id="essay-q9a" class="form-input" placeholder="Q9(A) Max Marks" step="0.1" />
                  <input type="number" id="essay-q9b" class="form-input" placeholder="Q9(B) Max Marks" step="0.1" />
                  <input type="number" id="essay-q10a" class="form-input" placeholder="Q10(A) Max Marks" step="0.1" />
                  <input type="number" id="essay-q10b" class="form-input" placeholder="Q10(B) Max Marks" step="0.1" />
                </div>
              </div>
            </div>
            
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-create">Cancel</button>
            <button class="btn btn-primary" id="save-test">Create Test</button>
          </div>
        </div>
      </div>
    `;const v=()=>u.innerHTML="";document.getElementById("close-create").onclick=v,document.getElementById("cancel-create").onclick=v,document.getElementById("create-test-overlay").onclick=m=>{m.target===m.currentTarget&&v()},document.getElementById("has-mcq").onchange=m=>{document.getElementById("mcq-config").style.display=m.target.checked?"flex":"none"},document.getElementById("has-se").onchange=m=>{document.getElementById("se-config").style.display=m.target.checked?"grid":"none"},document.getElementById("has-essay").onchange=m=>{document.getElementById("essay-config").style.display=m.target.checked?"block":"none"},document.getElementById("save-test").addEventListener("click",async()=>{const m=document.getElementById("new-test-name").value.trim(),b=document.getElementById("new-test-category").value;if(!m){y("Please enter a test name","error");return}const w=document.getElementById("has-mcq").checked,x=document.getElementById("has-se").checked,h=document.getElementById("has-essay").checked;if(!w&&!x&&!h){y("Please select at least one exam part.","error");return}const k={},$=C=>{const I=document.getElementById(C).value;if(!I)return null;const B=parseFloat(I);return isNaN(B)||B<=0?null:B};try{if(w){const I=$("mcq-max");if(!I)throw new Error("MCQ marks must be a positive number.");k.mcq={enabled:!0,fields:{mcq_marks:{max:I,compulsory:!0}}}}if(x){const I=$("se-q1"),B=$("se-q2"),A=$("se-q3"),R=$("se-q4");if(!I&&!B&&!A&&!R)throw new Error("Structured Essay must have at least one positive question max mark.");k.se={enabled:!0,fields:{}},I&&(k.se.fields.Q1={max:I,compulsory:!0}),B&&(k.se.fields.Q2={max:B,compulsory:!0}),A&&(k.se.fields.Q3={max:A,compulsory:!0}),R&&(k.se.fields.Q4={max:R,compulsory:!0})}if(h){const I=document.getElementById("essay-select").value,B=parseInt(I,10)||0;k.essay={enabled:!0,selectionCount:B,fields:{}};const A={"essay-q5":"Q5","essay-q6":"Q6","essay-q7":"Q7","essay-q8":"Q8","essay-q9a":"Q9_A","essay-q9b":"Q9_B","essay-q10a":"Q10_A","essay-q10b":"Q10_B"};let R=!1;for(let j in A){const P=$(j);P&&(k.essay.fields[A[j]]={max:P,compulsory:!1},R=!0)}if(!R)throw new Error("Essay must have at least one positive question max mark.")}const C=document.getElementById("save-test");C.disabled=!0,C.textContent="Creating...",await g.collection("batches").doc(e).collection("tests").add({name:m,typeId:b,locked:!1,marksCount:0,status:"unconfirmed",parts:k,createdAt:firebase.firestore.FieldValue.serverTimestamp()}),y("Test created!","success"),v(),t=b,document.querySelectorAll("#category-tabs .tab").forEach(I=>{I.classList.toggle("active",I.dataset.cat===b)}),i()}catch(C){y(C.message,"error"),document.getElementById("save-test").disabled=!1,document.getElementById("save-test").textContent="Create Test"}})}),document.querySelectorAll("#category-tabs .tab").forEach(u=>{u.addEventListener("click",()=>{document.querySelectorAll("#category-tabs .tab").forEach(p=>p.classList.remove("active")),u.classList.add("active"),t=u.dataset.cat,i()})}),await r(),await i()}let U=null,H=null,J=[],K={};async function at(a,e){const t=e.testId||new URLSearchParams(window.location.hash.split("?")[1]).get("testId");if(!t){window.location.hash="#/admin/tests";return}const l=f.get("selectedBatch");a.innerHTML=M("Exam Import",`
    <div class="page-header">
      <div>
        <h1>📊 Exam Import</h1>
        <p class="page-header-subtitle">Loading test details...</p>
      </div>
      <button class="btn btn-secondary" onclick="window.history.back()">Back</button>
    </div>
    <div id="import-content">
       <div class="skeleton skeleton-card" style="height:200px;"></div>
    </div>
  `),T();try{const c=await g.collection("batches").doc(l).collection("tests").doc(t).get();if(!c.exists)throw new Error("Test not found");U={id:c.id,...c.data()},J=(await g.collection("users").where("role","==","student").where("alYear","==",l).get()).docs.map(i=>({uid:i.id,...i.data()})).filter(i=>i.status==="approved"),st()}catch(c){document.getElementById("import-content").innerHTML=`<div class="card"><p class="text-error">${c.message}</p></div>`}}function st(){const a=document.getElementById("import-content"),e=Object.keys(U.parts||{});if(e.length===0){a.innerHTML='<div class="card"><p>This test does not have Stage 2 explicit parts.</p></div>';return}a.innerHTML=`
    <div class="card mb-4">
      <h3>${U.name}</h3>
      <p style="font-size:var(--fs-sm);color:var(--neutral-400);margin-bottom:1rem;">Select a part to import marks or perform manual corrections.</p>
      <div class="tabs mb-4" id="part-tabs">
         ${e.map((t,l)=>`<button class="tab ${l===0?"active":""}" data-part="${t}">${t.toUpperCase()}</button>`).join("")}
      </div>
    </div>
    <div id="part-workspace"></div>
  `,document.querySelectorAll("#part-tabs .tab").forEach(t=>{t.addEventListener("click",()=>{document.querySelectorAll("#part-tabs .tab").forEach(l=>l.classList.remove("active")),t.classList.add("active"),H=t.dataset.part,te()})}),H=e[0],te()}async function te(){const a=document.getElementById("part-workspace");a.innerHTML='<div class="skeleton skeleton-card" style="height:300px;"></div>';const e=f.get("selectedBatch"),t=await g.collection("batches").doc(e).collection("tests").doc(U.id).collection("parts").doc(H).collection("marks").get(),l={};t.docs.forEach(c=>{l[c.id]=c.data()}),K[H]=l,nt()}function se(){return H==="mcq"?["index_number","mcq_marks"]:H==="se"?["index_number","Q1","Q2","Q3","Q4"]:H==="essay"?["index_number","Q5","Q6","Q7","Q8","Q9_A","Q9_B","Q10_A","Q10_B"]:[]}function nt(){const a=document.getElementById("part-workspace"),e=U.parts[H];a.innerHTML=`
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem;">
      <div class="card">
         <h4 style="margin-bottom:1rem;">📥 Import via Spreadsheet</h4>
         <p style="font-size:var(--fs-sm);color:var(--neutral-400);margin-bottom:1rem;">
            Headers required: <code>${se().join(", ")}</code>
         </p>
         <div style="display:flex;gap:8px;margin-bottom:1rem;">
            <button class="btn btn-secondary btn-sm" id="btn-download-tpl">Download Template (XLSX)</button>
            <button class="btn btn-secondary btn-sm" id="btn-download-csv">Download Template (CSV)</button>
         </div>
         <div class="file-dropzone" id="import-dropzone">
            <div class="file-dropzone-icon">📊</div>
            <div class="file-dropzone-text">Drop your XLSX/CSV file here or click to browse</div>
         </div>
         <input type="file" id="import-file" accept=".xlsx,.xls,.csv" style="display:none" />
      </div>
      <div class="card" style="max-height:600px;overflow-y:auto;">
         <h4 style="margin-bottom:1rem;">📝 Manual Corrections & Review</h4>
         <p style="font-size:var(--fs-sm);color:var(--neutral-400);margin-bottom:1rem;">
            Existing records for ${H.toUpperCase()}.
         </p>
         <table class="data-table" style="font-size:12px;">
            <thead><tr>
               <th>Index</th><th>Name</th>
               ${Object.keys(e.fields).map(c=>`<th>${c}</th>`).join("")}
               <th>Action</th>
            </tr></thead>
            <tbody>
               ${J.map(c=>{const r=K[H][c.uid]||{fields:{}};return`<tr>
                     <td style="font-family:monospace;">${c.registrationNo}</td>
                     <td>${c.fullName}</td>
                     ${Object.keys(e.fields).map(i=>{const s=r.fields[i];let n='<span style="color:var(--neutral-500)">Pending</span>';return s&&s.status==="scored"?n=`<strong>${s.mark}</strong>`:s&&s.status==="absent"&&(n='<span style="color:var(--warning-400)">Absent</span>'),`<td>${n}</td>`}).join("")}
                     <td><button class="btn btn-ghost btn-sm btn-edit" data-uid="${c.uid}">Edit</button></td>
                  </tr>`}).join("")}
            </tbody>
         </table>
      </div>
    </div>
    
    <div id="preview-section" class="card" style="display:none;margin-top:1.5rem;">
      <h4 style="margin-bottom:1rem;display:flex;justify-content:space-between;align-items:center;">
        <span>🔍 Import Preview</span>
        <button class="btn btn-ghost btn-sm" id="close-preview">✕</button>
      </h4>
      <div id="preview-errors" style="margin-bottom:1rem;"></div>
      <div class="table-container" style="max-height:400px;overflow-y:auto;margin-bottom:1rem;">
         <table class="data-table" id="preview-table" style="font-size:12px;"></table>
      </div>
      <button class="btn btn-primary" id="btn-confirm-import" disabled>Commit Import</button>
    </div>
  `,document.getElementById("btn-download-tpl").onclick=()=>pe(!1),document.getElementById("btn-download-csv").onclick=()=>pe(!0);const t=document.getElementById("import-dropzone"),l=document.getElementById("import-file");t.onclick=()=>l.click(),t.ondragover=c=>{c.preventDefault(),t.classList.add("dragover")},t.ondragleave=()=>t.classList.remove("dragover"),t.ondrop=c=>{c.preventDefault(),t.classList.remove("dragover"),ve(c.dataTransfer.files[0])},l.onchange=c=>ve(c.target.files[0]),document.getElementById("close-preview").onclick=()=>{document.getElementById("preview-section").style.display="none",l.value=""},document.querySelectorAll(".btn-edit").forEach(c=>{c.onclick=()=>it(c.dataset.uid)})}function pe(a){const e=se(),t=[e,...J.map(r=>[r.registrationNo,...Array(e.length-1).fill("")])],l=XLSX.utils.aoa_to_sheet(t),c=XLSX.utils.book_new();XLSX.utils.book_append_sheet(c,l,"Marks"),a?XLSX.writeFile(c,`${U.name}_${H}_template.csv`):XLSX.writeFile(c,`${U.name}_${H}_template.xlsx`)}let Y=null;function ve(a){if(!a)return;const e=new FileReader;e.onload=t=>{try{const l=XLSX.read(t.target.result,{type:"array"}),c=l.Sheets[l.SheetNames[0]],r=XLSX.utils.sheet_to_json(c,{header:1,defval:""}),i=r[0]||[],s=r.slice(1),n=se(),o={},d=[],u=[],p=[],v=new Set;i.forEach(($,C)=>{const I=String($).trim();v.has(I)&&p.push(I),v.add(I),n.includes(I)?o[I]=C:I&&u.push(I)}),n.forEach($=>{o[$]===void 0&&d.push($)});const m=[];if(d.length&&m.push(`Missing required headers: ${d.join(", ")}`),p.length&&m.push(`Duplicated headers: ${p.join(", ")}`),u.length&&m.push(`Extra unrecognized columns found (delete or exclude them): ${u.join(", ")}`),m.length>0){ge(m,[],[]);return}const b=U.parts[H],w={};J.forEach($=>w[$.registrationNo]=$);const x=[],h=new Set,k=[];s.forEach(($,C)=>{const I=C+2,B=String($[o.index_number]).trim();if(!B)return;const A=[],R=w[B];R||A.push(`Unknown index '${B}'`),h.has(B)&&A.push(`Duplicate index in file '${B}'`),h.add(B);const j={};n.filter(P=>P!=="index_number").forEach(P=>{const D=String($[o[P]]).trim(),O=b.fields[P]?.max;if(D==="")j[P]={raw:"",status:"preserve",mark:null};else if(D.toLowerCase()==="ab"||D.toLowerCase()==="absent")j[P]={raw:D,status:"absent",mark:null};else{const S=Number(D);!/^-?\d+(\.\d+)?$/.test(D)||isNaN(S)||!isFinite(S)?A.push(`[${P}] Invalid numeric value: '${D}'`):S<0?A.push(`[${P}] Negative marks not allowed: '${D}'`):O&&S>O?A.push(`[${P}] Exceeds max (${O}): '${D}'`):j[P]={raw:D,status:"scored",mark:S}}}),A.length>0&&k.push(`Row ${I}: ${A.join(" | ")}`),R&&x.push({rowNum:I,student:R,newFields:j})}),ge([],k,x)}catch(l){y("Error parsing file: "+l.message,"error")}},e.readAsArrayBuffer(a)}function ge(a,e,t){document.getElementById("preview-section").style.display="block";const l=document.getElementById("preview-errors"),c=[...a,...e];if(c.length>0)l.innerHTML=`<div style="background:var(--error-bg);padding:1rem;border-radius:4px;color:var(--error-400);font-size:13px;max-height:200px;overflow-y:auto;">
         <strong style="display:block;margin-bottom:8px;">Validation Failed (${c.length} errors)</strong>
         <ul style="margin:0;padding-left:1rem;">${c.map(r=>`<li>${r}</li>`).join("")}</ul>
      </div>`,document.getElementById("preview-table").innerHTML="",document.getElementById("btn-confirm-import").disabled=!0,Y=null;else{l.innerHTML=`<div style="background:var(--success-bg);padding:1rem;border-radius:4px;color:var(--success-400);font-size:13px;">
         <strong>✅ Validation Passed. ${t.length} rows processed.</strong>
      </div>`;const r=se().filter(s=>s!=="index_number");let i="<thead><tr><th>Row</th><th>Index</th><th>Name</th>";r.forEach(s=>i+=`<th>${s} (Old ➔ New)</th>`),i+="</tr></thead><tbody>",t.forEach(s=>{i+=`<tr>
            <td>${s.rowNum}</td>
            <td style="font-family:monospace;">${s.student.registrationNo}</td>
            <td>${s.student.fullName}</td>`;const n=K[H][s.student.uid]?.fields||{};r.forEach(o=>{const d=n[o];let u='<span style="color:var(--neutral-500)">[Pending]</span>';d&&d.status==="scored"?u=d.mark:d&&d.status==="absent"&&(u="AB");const p=s.newFields[o];let v="";p.status==="preserve"?v='<span style="color:var(--neutral-500)">[Preserve]</span>':p.status==="scored"?v=`<strong style="color:var(--success-400)">${p.mark}</strong>`:p.status==="absent"&&(v='<strong style="color:var(--warning-400)">AB</strong>'),i+=`<td>${u} ➔ ${v}</td>`}),i+="</tr>"}),i+="</tbody>",document.getElementById("preview-table").innerHTML=i,document.getElementById("btn-confirm-import").disabled=!1,Y=t}}document.addEventListener("click",async a=>{if(a.target.id==="btn-confirm-import"){if(!Y)return;const e=a.target;e.disabled=!0,e.innerHTML='<span class="spinner"></span> Saving...';try{const t=f.get("selectedBatch"),l=400;let c=0;for(let r=0;r<Y.length;r+=l){const i=Y.slice(r,r+l),s=g.batch();i.forEach(n=>{const o=n.student.uid,d=g.collection("batches").doc(t).collection("tests").doc(U.id).collection("parts").doc(H).collection("marks").doc(o),p={...(K[H][o]||{fields:{}}).fields};let v=!1;if(Object.keys(n.newFields).forEach(m=>{const b=n.newFields[m];b.status!=="preserve"&&(p[m]={status:b.status,mark:b.mark},v=!0)}),v){s.set(d,{studentId:n.student.registrationNo,studentName:n.student.fullName,fields:p,updatedAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:!0});const m=g.collection("batches").doc(t).collection("tests").doc(U.id).collection("history").doc();s.set(m,{timestamp:firebase.firestore.FieldValue.serverTimestamp(),actorUid:f.get("user").uid,action:"import",studentUid:o,partId:H,changes:n.newFields})}}),await s.commit(),c+=i.length}y(`Imported ${c} rows successfully!`,"success"),document.getElementById("preview-section").style.display="none",document.getElementById("import-file").value="",Y=null,await te()}catch(t){y("Import failed: "+t.message,"error"),e.disabled=!1,e.textContent="Commit Import"}}});function it(a){const e=J.find(i=>i.uid===a);if(!e)return;const t=U.parts[H],l=K[H][a]||{fields:{}},c=Object.keys(t.fields).map(i=>{const s=l.fields[i],n=t.fields[i].max;return`
        <div class="form-group mb-4">
          <label class="form-label">${i} (Max: ${n})</label>
          <div style="display:flex;gap:8px;">
             <select class="form-select status-sel" data-field="${i}" style="width:120px;">
                <option value="pending" ${!s||s.status==="pending"?"selected":""}>Pending</option>
                <option value="scored" ${s&&s.status==="scored"?"selected":""}>Scored</option>
                <option value="absent" ${s&&s.status==="absent"?"selected":""}>Absent</option>
             </select>
             <input type="number" step="0.1" class="form-input mark-val" data-field="${i}" value="${s&&s.status==="scored"?s.mark:""}" placeholder="Mark" ${!s||s.status!=="scored"?"disabled":""} />
          </div>
        </div>
      `}).join(""),r=document.createElement("div");r.id="edit-modal-wrapper",r.innerHTML=`
      <div class="modal-overlay" id="edit-overlay">
        <div class="modal">
          <div class="modal-header">
            <h3>Manual Correction - ${e.fullName}</h3>
            <button class="modal-close" onclick="document.getElementById('edit-modal-wrapper').remove()">✕</button>
          </div>
          <div class="modal-body">
             <div class="alert alert-warning mb-4" style="font-size:12px;">This action will be explicitly recorded in history.</div>
             ${c}
          </div>
          <div class="modal-footer" style="justify-content:space-between;">
            <button class="btn btn-secondary" onclick="document.getElementById('edit-modal-wrapper').remove()">Cancel</button>
            <button class="btn btn-primary" id="btn-save-correction">Save Correction</button>
          </div>
        </div>
      </div>
  `,document.body.appendChild(r),r.querySelectorAll(".status-sel").forEach(i=>{i.onchange=()=>{const s=r.querySelector(`.mark-val[data-field="${i.dataset.field}"]`);i.value==="scored"?s.disabled=!1:(s.disabled=!0,s.value="")}}),document.getElementById("btn-save-correction").onclick=async()=>{const i=document.getElementById("btn-save-correction");i.disabled=!0,i.textContent="Saving...";const s={};let n=!1;if(r.querySelectorAll(".status-sel").forEach(o=>{const d=o.dataset.field,u=o.value,p=r.querySelector(`.mark-val[data-field="${d}"]`);if(u==="scored"){const v=parseFloat(p.value),m=t.fields[d].max;(isNaN(v)||v<0||v>m)&&(y(`Invalid mark for ${d}. Must be 0 to ${m}.`,"error"),n=!0),s[d]={status:u,mark:v}}else s[d]={status:u,mark:null}}),n){i.disabled=!1,i.textContent="Save Correction";return}try{const o=f.get("selectedBatch"),d=g.batch(),u=g.collection("batches").doc(o).collection("tests").doc(U.id).collection("parts").doc(H).collection("marks").doc(a);d.set(u,{studentId:e.registrationNo,studentName:e.fullName,fields:s,updatedAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:!0});const p=g.collection("batches").doc(o).collection("tests").doc(U.id).collection("history").doc();d.set(p,{timestamp:firebase.firestore.FieldValue.serverTimestamp(),actorUid:f.get("user").uid,action:"manual_correction",studentUid:a,partId:H,changes:s}),await d.commit(),y("Correction saved","success"),r.remove(),await te()}catch(o){y(o.message,"error"),i.disabled=!1,i.textContent="Save Correction"}}}let z=null,xe=[],Ee={};async function ot(a,e){const t=e.testId||new URLSearchParams(window.location.hash.split("?")[1]).get("testId");if(!t){window.location.hash="#/admin/tests";return}const l=f.get("selectedBatch");a.innerHTML=M("Exam Analysis",`
    <div class="page-header">
      <div>
        <h1>📈 Exam Analysis</h1>
        <p class="page-header-subtitle">Loading data...</p>
      </div>
      <button class="btn btn-secondary" onclick="window.history.back()">Back</button>
    </div>
    <div id="analysis-content">
       <div class="skeleton skeleton-card" style="height:300px;"></div>
    </div>
  `),T();try{const c=await g.collection("batches").doc(l).collection("tests").doc(t).get();if(!c.exists)throw new Error("Test not found");z={id:c.id,...c.data()},xe=(await g.collection("users").where("role","==","student").where("alYear","==",l).get()).docs.map(s=>({uid:s.id,...s.data()})).filter(s=>s.status==="approved");const i=Object.keys(z.parts||{});for(const s of i){const n=await g.collection("batches").doc(l).collection("tests").doc(t).collection("parts").doc(s).collection("marks").get(),o={};n.forEach(d=>{o[d.id]=d.data()}),Ee[s]=o}ke()}catch(c){document.getElementById("analysis-content").innerHTML=`<div class="card"><p class="text-error">${c.message}</p></div>`}}function oe(a,e,t){let l=0,c=0,r=0,i=0;xe.forEach(o=>{const u=Ee[a]?.[o.uid]?.fields?.[e];!u||u.status==="pending"?i++:u.status==="absent"?r++:u.status==="scored"&&(l++,c+=u.mark)});const s=l>0?c/l:0,n=t>0&&l>0?s/t*100:0;return{scoredCount:l,absentCount:r,pendingMissingCount:i,averageRaw:s,averagePercentage:n,sumScored:c}}function ke(){const a=document.getElementById("analysis-content"),e=Object.keys(z.parts||{});if(e.length===0){a.innerHTML='<div class="card"><p>Legacy single-part exam. Use original marks view.</p></div>';return}const t=[];if(z.parts.mcq?.enabled){const l=z.parts.mcq.fields.mcq_marks,c=oe("mcq","mcq_marks",l.max);t.push(re("MCQ Total",l.max,c))}z.parts.se?.enabled&&["Q1","Q2","Q3","Q4"].forEach(l=>{const c=z.parts.se.fields[l];if(c){const r=oe("se",l,c.max);t.push(re(`SE ${l}`,c.max,r))}}),z.parts.essay?.enabled&&["Q5","Q6","Q7","Q8","Q9_A","Q9_B","Q10_A","Q10_B"].forEach(l=>{const c=z.parts.essay.fields[l];if(c){const r=oe("essay",l,c.max);t.push(re(`Essay ${l}`,c.max,r))}}),a.innerHTML=`
    <div class="card mb-4">
      <h3 style="margin-bottom:0.5rem;">${z.name}</h3>
      <div style="font-size:var(--fs-sm);color:var(--neutral-400);display:flex;gap:1rem;flex-wrap:wrap;">
         <span><strong>Type:</strong> ${z.typeId}</span>
         <span><strong>Batch:</strong> ${f.get("selectedBatch")}</span>
         <span><strong>Created:</strong> ${_(z.createdAt)}</span>
         <span><strong>Status:</strong> ${z.status==="confirmed"?'<span class="badge badge-success">Confirmed</span>':'<span class="badge badge-warning">Unconfirmed Scoring</span>'}</span>
         <span><strong>Enabled Parts:</strong> ${e.map(l=>l.toUpperCase()).join(", ")}</span>
      </div>
    </div>
    
    <div class="card mb-4">
      <h4 style="margin-bottom:1rem;">📊 Question-Level Averages (Enabled Parts)</h4>
      <p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-bottom:1rem;">
         * Average of scored answers only. Pending, absent, and missing records are excluded from denominators. Optional questions may represent different student groups and cannot automatically be compared as difficulty measures.
      </p>
      <div class="table-container" style="overflow-x:auto;">
         <table class="data-table" style="font-size:12px; white-space:nowrap;">
            <thead>
               <tr>
                  <th>Field</th>
                  <th>Max</th>
                  <th>Avg Raw</th>
                  <th>Avg %</th>
                  <th>Scored</th>
                  <th>Absent</th>
                  <th>Pending/Missing</th>
               </tr>
            </thead>
            <tbody>
               ${t.join("")}
            </tbody>
         </table>
      </div>
    </div>

    <div class="card mb-4" id="scoring-config-section">
      <h4 style="margin-bottom:1rem;">⚙️ Final Scoring Configuration</h4>
      ${rt()}
    </div>
  `,z.status!=="confirmed"&&(document.getElementById("btn-confirm-scoring").onclick=lt)}function re(a,e,t){const l=t.scoredCount===0?'<span class="text-muted">No marks available</span>':t.averageRaw.toFixed(2),c=t.scoredCount===0?"-":t.averagePercentage.toFixed(2)+"%";return`<tr>
    <td><strong>${a}</strong></td>
    <td>${e}</td>
    <td style="color:var(--cyan-400);font-weight:600;">${l}</td>
    <td>${c}</td>
    <td>${t.scoredCount}</td>
    <td>${t.absentCount}</td>
    <td>${t.pendingMissingCount}</td>
  </tr>`}function rt(){return z.status==="confirmed"?`
        <div class="alert alert-success" style="font-size:var(--fs-sm);">
          <strong>Scoring scheme is confirmed.</strong> Overall scores are activated.
        </div>
        <p style="font-size:13px;margin-top:1rem;color:var(--neutral-300);">To alter the scheme, you must create a new revision (Stage 4 constraint - UI for revision creation is pending explicit owner requirements for history diffing).</p>
      `:`
      <div style="font-size:var(--fs-sm);color:var(--neutral-300);margin-bottom:1rem;">
         The exam is currently <strong>unconfirmed</strong>. Overall totals and percentages will remain pending until a schema is explicitly approved.
      </div>
      <div class="form-group mb-4">
         <label class="form-label">Total Exam Maximum (Target Scale)</label>
         <input type="number" class="form-input" id="conf-total-max" value="100" />
      </div>
      <div class="form-group mb-4">
         <label style="display:flex;align-items:center;gap:8px;font-weight:600;">
            <input type="checkbox" id="conf-strict-pending" checked /> Treat pending parts as incomplete overall
         </label>
      </div>
      <button class="btn btn-primary" id="btn-confirm-scoring">Approve & Confirm Scoring Scheme</button>
  `}async function lt(){const a=parseFloat(document.getElementById("conf-total-max").value);if(isNaN(a)||a<=0){y("Invalid target scale.","error");return}if(!confirm("Are you sure? Once confirmed, overall results will be calculated using this schema."))return;const e=document.getElementById("btn-confirm-scoring");e.disabled=!0,e.textContent="Saving...";try{const t=f.get("selectedBatch");await g.collection("batches").doc(t).collection("tests").doc(z.id).update({status:"confirmed",scoringConfig:{totalMax:a,strictPending:document.getElementById("conf-strict-pending").checked,confirmedAt:firebase.firestore.FieldValue.serverTimestamp(),confirmedBy:f.get("user").uid}}),y("Scoring scheme confirmed!","success"),z.status="confirmed",ke()}catch(t){y(t.message,"error"),e.disabled=!1,e.textContent="Approve & Confirm Scoring Scheme"}}async function dt(a){a.innerHTML=M("Manage Exam Types",`
    <div class="page-header">
      <div>
        <h1>📑 Exam Types</h1>
        <p class="page-header-subtitle">Manage reusable types for tests and exams.</p>
      </div>
      <button class="btn btn-primary" id="create-type-btn">+ New Type</button>
    </div>
    <div id="types-list">
      <div class="skeleton skeleton-card mb-4"></div>
    </div>
    <div id="type-modal-container"></div>
  `),T();let e=[];async function t(){try{e=await V.getAllExamTypes(),l()}catch(r){console.error(r),document.getElementById("types-list").innerHTML='<div class="empty-state">Failed to load types.</div>'}}function l(){const r=document.getElementById("types-list");if(e.length===0){r.innerHTML='<div class="empty-state">No exam types found.</div>';return}r.innerHTML=e.map(i=>`
      <div class="card mb-4" style="display:flex;align-items:center;justify-content:space-between;gap:1rem;">
        <div>
          <h4 style="display:flex;align-items:center;gap:8px;">
            ${i.name}
            ${i.active?'<span class="badge badge-success">Active</span>':'<span class="badge badge-secondary">Inactive</span>'}
          </h4>
          <p style="font-size:var(--fs-xs);color:var(--neutral-500);margin-top:4px;">
            Canonical: ${i.canonicalName}
          </p>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-secondary btn-sm rename-type" data-id="${i.id}" data-name="${i.name}">Rename</button>
          <button class="btn ${i.active?"btn-secondary":"btn-success"} btn-sm toggle-active" data-id="${i.id}" data-active="${i.active}">
            ${i.active?"Deactivate":"Activate"}
          </button>
        </div>
      </div>
    `).join(""),r.querySelectorAll(".rename-type").forEach(i=>{i.addEventListener("click",()=>c(i.dataset.id,i.dataset.name))}),r.querySelectorAll(".toggle-active").forEach(i=>{i.addEventListener("click",async()=>{const s=i.dataset.id,n=i.dataset.active==="true";try{n?await F("Deactivating this type will hide it from new exam creation menus. Existing exams will remain unaffected. Proceed?")&&(await V.deactivateExamType(s),y("Type deactivated.","success")):(await V.activateExamType(s),y("Type activated.","success")),t()}catch(o){y(o.message,"error")}})})}function c(r,i){const s=document.getElementById("type-modal-container");s.innerHTML=`
      <div class="modal-overlay" id="rename-overlay">
        <div class="modal">
          <div class="modal-header">
            <h3>Rename Exam Type</h3>
            <button class="modal-close" id="close-rename">✕</button>
          </div>
          <div class="modal-body">
            <input type="text" class="form-input" id="rename-input" value="${i}" />
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-rename">Cancel</button>
            <button class="btn btn-primary" id="save-rename">Save</button>
          </div>
        </div>
      </div>
    `;const n=()=>s.innerHTML="";document.getElementById("close-rename").onclick=n,document.getElementById("cancel-rename").onclick=n,document.getElementById("save-rename").onclick=async()=>{const o=document.getElementById("rename-input").value;try{await V.renameExamType(r,i,o),y("Renamed successfully","success"),n(),t()}catch(d){y(d.message,"error")}}}document.getElementById("create-type-btn").addEventListener("click",()=>{const r=document.getElementById("type-modal-container");r.innerHTML=`
      <div class="modal-overlay" id="create-overlay">
        <div class="modal">
          <div class="modal-header">
            <h3>New Exam Type</h3>
            <button class="modal-close" id="close-create">✕</button>
          </div>
          <div class="modal-body">
            <input type="text" class="form-input" id="create-input" placeholder="e.g., Weekly Quiz" />
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-create">Cancel</button>
            <button class="btn btn-primary" id="save-create">Create</button>
          </div>
        </div>
      </div>
    `;const i=()=>r.innerHTML="";document.getElementById("close-create").onclick=i,document.getElementById("cancel-create").onclick=i,document.getElementById("save-create").onclick=async()=>{const s=document.getElementById("create-input").value;try{await V.createExamType(s),y("Created successfully","success"),i(),t()}catch(n){n.message.includes("already exists")||n.code==="permission-denied"||n.code==="already-exists"?y("An exam type with this name already exists.","error"):y(n.message,"error")}}}),await t()}const ct=[{id:"main",label:"Main Tests"},{id:"mock",label:"Mock Tests"},{id:"unit_paper",label:"Unit Paper Tests"},{id:"full_paper",label:"Full Paper Tests"}];async function mt(a){const e=f.get("selectedBatch");a.innerHTML=M("Rankings",`
    <div class="page-header">
      <div>
        <h1>🏆 Rankings & Leaderboard</h1>
        <p class="page-header-subtitle">A/L ${e} Batch</p>
      </div>
    </div>
    <div class="filter-bar">
      <div class="form-group">
        <label>Category *</label>
        <select class="form-select" id="rank-category">
          ${ct.map((o,d)=>`<option value="${o.id}" ${d===0?"selected":""}>${o.label}</option>`).join("")}
        </select>
      </div>
      <div class="form-group">
        <label>Test</label>
        <select class="form-select" id="rank-test">
          <option value="__cumulative__">Cumulative Average</option>
        </select>
      </div>
      <div class="form-group">
        <label>District</label>
        <select class="form-select" id="rank-district">
          <option value="">All Districts</option>
          <option value="Matara">Matara</option>
          <option value="Hambantota/Tangalle">Hambantota/Tangalle</option>
        </select>
      </div>
      <div class="form-group">
        <label>Stream</label>
        <select class="form-select" id="rank-stream">
          <option value="">All Streams</option>
          <option value="Mathematics">Mathematics</option>
          <option value="Biology">Biology</option>
        </select>
      </div>
      <button class="btn btn-primary" id="apply-filters" style="align-self:flex-end;">Apply</button>
    </div>
    <div id="swing-bar-section" class="card mb-6" style="text-align:center;">
      <h4 style="margin-bottom:0.5rem;">🏆 Top 3</h4>
      <p style="font-size:var(--fs-xs);color:var(--neutral-500);margin-bottom:1rem;">Top performers based on selected filters</p>
      <div class="swing-bar-container" id="swing-bar"></div>
    </div>
    <div class="table-container">
      <table class="data-table">
        <thead><tr><th>Rank</th><th>Student</th><th>Reg. No</th><th>Stream</th><th>District</th><th>Marks / Avg</th></tr></thead>
        <tbody id="ranking-tbody"><tr><td colspan="6" style="text-align:center;padding:2rem;">Select filters and click Apply</td></tr></tbody>
      </table>
    </div>
  `),T();let t=[],l=[];async function c(){try{t=(await g.collection("users").where("role","==","student").where("alYear","==",e).where("status","==","approved").get()).docs.map(d=>({uid:d.id,...d.data()}))}catch(o){console.error("Rankings load error:",o);const d=o.message?.includes("permission");document.getElementById("ranking-tbody").innerHTML=`<tr><td colspan="6"><div style="padding:2rem;text-align:center;">
              <div style="font-size:2rem;margin-bottom:0.5rem;">${d?"🔒":"❌"}</div>
              <div style="font-size:var(--fs-sm);color:var(--error-400);font-weight:600;">${d?"Firestore Permission Denied":"Failed to load data"}</div>
              ${d?'<p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-top:0.5rem;">Access Denied. Ensure your session is valid.</p>':""}
            </div></td></tr>`}}async function r(o){try{l=(await g.collection("batches").doc(e).collection("tests").get()).docs.map(v=>({id:v.id,...v.data()})).filter(v=>v.category===o);const u=document.getElementById("rank-test"),p=u.value;u.innerHTML='<option value="__cumulative__">Cumulative Average</option>'+l.map(v=>`<option value="${v.id}">${v.name}</option>`).join(""),[...u.options].some(v=>v.value===p)&&(u.value=p)}catch(d){console.error("Rankings load tests error:",d)}}async function i(){const o=document.getElementById("rank-category").value,d=document.getElementById("rank-test").value,u=document.getElementById("rank-district").value,p=document.getElementById("rank-stream").value;await r(o);let v={};d==="__cumulative__"?((await Promise.all(l.map(w=>g.collection("batches").doc(e).collection("tests").doc(w.id).collection("marks").get()))).forEach(w=>{w.docs.forEach(x=>{const h=x.data();v[x.id]||(v[x.id]={total:0,count:0,uid:x.id}),v[x.id].total+=h.marks||0,v[x.id].count+=1})}),Object.values(v).forEach(w=>{w.avg=w.count>0?w.total/w.count:0})):(await g.collection("batches").doc(e).collection("tests").doc(d).collection("marks").get()).docs.forEach(w=>{const x=w.data();v[w.id]={total:x.marks||0,count:1,avg:x.marks||0,uid:w.id}});let m=Object.values(v).map(b=>{const w=t.find(x=>x.uid===b.uid);return w?{...w,avgMarks:Math.round(b.avg*100)/100}:null}).filter(Boolean);u&&(m=m.filter(b=>b.district===u)),p&&(m=m.filter(b=>b.stream===p)),m.sort((b,w)=>w.avgMarks-b.avgMarks),s(m.slice(0,3)),n(m)}function s(o){const d=document.getElementById("swing-bar");if(o.length===0){d.innerHTML='<p style="color:var(--neutral-500);padding:2rem;">No data available</p>';return}if(o.length===1){const b=o[0];d.innerHTML=`
        <div class="swing-bar-item gold" style="--delay: 0.1s;">
          ${b.profilePhotoUrl?`<img src="${b.profilePhotoUrl}" class="swing-bar-avatar" style="--delay:0.1s">`:`<div class="swing-bar-avatar" style="--delay:0.1s;display:flex;align-items:center;justify-content:center;background:var(--gradient-primary);font-weight:700;font-size:1.2rem;">${q(b.fullName)}</div>`}
          <div class="swing-bar-name" style="--delay:0.1s">${b.fullName}</div>
          <div class="swing-bar-rank" style="--delay:0.1s">${b.avgMarks} marks</div>
          <div style="font-size:0.7rem;color:var(--neutral-400);--delay:0.1s">📍 ${b.district||""}</div>
          <div class="swing-bar-bar" style="--delay:0.1s"><span class="swing-bar-crown">👑</span>1st</div>
        </div>`;return}if(o.length===2){const b=[o[1],o[0]],w=["silver","gold"],x=["2nd","1st"],h=["0.3s","0.1s"];d.innerHTML=b.map((k,$)=>`
        <div class="swing-bar-item ${w[$]}" style="--delay: ${h[$]};">
          ${k.profilePhotoUrl?`<img src="${k.profilePhotoUrl}" class="swing-bar-avatar" style="--delay:${h[$]}">`:`<div class="swing-bar-avatar" style="--delay:${h[$]};display:flex;align-items:center;justify-content:center;background:var(--gradient-primary);font-weight:700;font-size:1.2rem;">${q(k.fullName)}</div>`}
          <div class="swing-bar-name" style="--delay:${h[$]}">${k.fullName}</div>
          <div class="swing-bar-rank" style="--delay:${h[$]}">${k.avgMarks} marks</div>
          <div style="font-size:0.7rem;color:var(--neutral-400);--delay:${h[$]}">📍 ${k.district||""}</div>
          <div class="swing-bar-bar" style="--delay:${h[$]}">${w[$]==="gold"?'<span class="swing-bar-crown">👑</span>':""}${x[$]}</div>
        </div>
      `).join("");return}const u=[o[1],o[0],o[2]],p=["silver","gold","bronze"],v=["2nd","1st","3rd"],m=["0.3s","0.1s","0.5s"];d.innerHTML=u.map((b,w)=>`
      <div class="swing-bar-item ${p[w]}" style="--delay: ${m[w]};">
        ${b.profilePhotoUrl?`<img src="${b.profilePhotoUrl}" class="swing-bar-avatar" style="--delay:${m[w]}">`:`<div class="swing-bar-avatar" style="--delay:${m[w]};display:flex;align-items:center;justify-content:center;background:var(--gradient-primary);font-weight:700;font-size:1.2rem;">${q(b.fullName)}</div>`}
        <div class="swing-bar-name" style="--delay:${m[w]}">${b.fullName}</div>
        <div class="swing-bar-rank" style="--delay:${m[w]}">${b.avgMarks} marks</div>
        <div style="font-size:0.7rem;color:var(--neutral-400);--delay:${m[w]}">📍 ${b.district||""}</div>
        <div class="swing-bar-bar" style="--delay:${m[w]}">
          ${p[w]==="gold"?'<span class="swing-bar-crown">👑</span>':""}
          ${v[w]}
        </div>
      </div>
    `).join("")}function n(o){const d=document.getElementById("ranking-tbody");if(o.length===0){d.innerHTML='<tr><td colspan="6"><div class="empty-state" style="padding:1rem;"><p class="text-muted">No rankings available</p></div></td></tr>';return}d.innerHTML=o.map((u,p)=>`
      <tr>
        <td>
          <span style="font-weight:700;font-size:var(--fs-lg);${p===0?"color:var(--gold)":p===1?"color:var(--silver)":p===2?"color:var(--bronze)":"color:var(--neutral-300)"}">
            ${p<3?["🥇","🥈","🥉"][p]:"#"+(p+1)}
          </span>
        </td>
        <td>
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="user-avatar" style="width:36px;height:36px;font-size:0.7rem;">
              ${u.profilePhotoUrl?`<img src="${u.profilePhotoUrl}">`:q(u.fullName)}
            </div>
            <span style="font-weight:500;">${u.fullName}</span>
          </div>
        </td>
        <td style="font-family:monospace;color:var(--cyan-400);">${u.registrationNo}</td>
        <td>${u.stream}</td>
        <td>${u.district}</td>
        <td style="font-weight:700;color:var(--white);font-size:var(--fs-lg);">${u.avgMarks}</td>
      </tr>
    `).join("")}document.getElementById("apply-filters").addEventListener("click",i),document.getElementById("rank-category").addEventListener("change",async o=>{await r(o.target.value),i()}),document.getElementById("rank-test").addEventListener("change",i),document.getElementById("rank-district").addEventListener("change",i),document.getElementById("rank-stream").addEventListener("change",i),await c(),await r("main"),i()}async function ut(a){const e=f.get("selectedBatch");a.innerHTML=M("Homework",`
    <div class="page-header">
      <div>
        <h1>📚 Homework Management</h1>
        <p class="page-header-subtitle">A/L ${e} Batch</p>
      </div>
      <div style="display:flex;gap:8px;">
        <button class="btn btn-secondary" id="set-reminder-btn">📢 Set Reminder</button>
        <button class="btn btn-primary" id="create-hw-btn">+ Create Homework</button>
      </div>
    </div>
    <div class="card mb-6" id="reminder-section" style="display:none;">
      <div class="reminder-banner">
        <span class="reminder-banner-icon">📢</span>
        <span class="reminder-banner-text" id="reminder-text"></span>
        <button class="btn btn-ghost btn-sm" id="clear-reminder" style="margin-left:auto;">✕ Clear</button>
      </div>
    </div>
    <div id="homework-list">
      <div class="skeleton skeleton-card mb-4"></div>
    </div>
    <hr style="border-color:var(--glass-border);margin:2rem 0;">
    <h3 style="margin-bottom:1rem;">✅ Mark Homework Completion</h3>
    <div class="card">
      <div class="filter-bar" style="margin-bottom:1.5rem;">
        <div class="form-group" style="flex:1;min-width:200px;">
          <label class="form-label">Search Student by Index</label>
          <input type="text" class="form-input" id="hw-student-search" placeholder="Enter registration number..." />
        </div>
        <div class="form-group" style="min-width:200px;">
          <label class="form-label">Homework</label>
          <select class="form-select" id="hw-select"></select>
        </div>
        <button class="btn btn-primary" id="hw-search-btn" style="align-self:flex-end;">Search</button>
      </div>
      <div id="hw-student-result"></div>
    </div>
    <div id="hw-modal-container"></div>
  `),T();let t=[];async function l(){try{t=(await g.collection("batches").doc(e).collection("homework").orderBy("createdAt","desc").get()).docs.map(d=>({id:d.id,...d.data()})),c();const o=document.getElementById("hw-select");o.innerHTML=t.map(d=>`<option value="${d.id}">${d.title}</option>`).join("")}catch(n){console.error("Homework load error:",n);const o=n.message?.includes("permission");document.getElementById("homework-list").innerHTML=`<div style="padding:2rem;text-align:center;">
              <div style="font-size:2rem;margin-bottom:0.5rem;">${o?"🔒":"❌"}</div>
              <div style="font-size:var(--fs-sm);color:var(--error-400);font-weight:600;">${o?"Firestore Permission Denied":"Failed to load homework"}</div>
              ${o?'<p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-top:0.5rem;">Access Denied. Ensure your session is valid.</p>':""}
            </div>`}}function c(){const n=document.getElementById("homework-list");if(t.length===0){n.innerHTML='<div class="empty-state"><div class="empty-state-icon">📚</div><div class="empty-state-title">No homework created</div></div>';return}n.innerHTML=t.map(o=>`
      <div class="homework-card mb-4">
        <div class="homework-status-icon pending">📚</div>
        <div style="flex:1;">
          <h4 style="font-size:var(--fs-base);">${o.title}</h4>
          <p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-top:2px;">${o.description||""}</p>
          <p style="font-size:var(--fs-xs);color:var(--neutral-500);margin-top:4px;">Due: ${_(o.dueDate)} · Created: ${_(o.createdAt)}</p>
        </div>
        <button class="btn btn-ghost btn-sm delete-hw" data-id="${o.id}">🗑️</button>
      </div>
    `).join(""),n.querySelectorAll(".delete-hw").forEach(o=>{o.addEventListener("click",async()=>{await F("Delete this homework?")&&(await g.collection("batches").doc(e).collection("homework").doc(o.dataset.id).delete(),y("Homework deleted","success"),l())})})}async function r(){try{const n=await g.collection("batches").doc(e).collection("settings").doc("reminder").get();n.exists&&n.data().active&&(document.getElementById("reminder-section").style.display="block",document.getElementById("reminder-text").textContent=n.data().text)}catch{}}document.getElementById("set-reminder-btn").addEventListener("click",()=>{const n=document.getElementById("hw-modal-container");n.innerHTML=`
      <div class="modal-overlay" id="reminder-overlay">
        <div class="modal">
          <div class="modal-header">
            <h3>📢 Set Reminder Notice</h3>
            <button class="modal-close" id="close-reminder">✕</button>
          </div>
          <div class="modal-body">
            <p style="font-size:var(--fs-sm);color:var(--neutral-400);margin-bottom:1rem;">This notice will appear on all student dashboards.</p>
            <div class="form-group">
              <label class="form-label">Reminder Message</label>
              <textarea class="form-textarea" id="reminder-input" placeholder='e.g., "Submit Thermodynamics Tute by Friday"'></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-reminder">Cancel</button>
            <button class="btn btn-primary" id="save-reminder">Set Reminder</button>
          </div>
        </div>
      </div>`,document.getElementById("close-reminder").onclick=()=>n.innerHTML="",document.getElementById("cancel-reminder").onclick=()=>n.innerHTML="",document.getElementById("save-reminder").onclick=async()=>{const o=document.getElementById("reminder-input").value.trim();if(!o){y("Enter a message","error");return}await g.collection("batches").doc(e).collection("settings").doc("reminder").set({text:o,active:!0}),y("Reminder set","success"),n.innerHTML="",r()}}),document.getElementById("clear-reminder").addEventListener("click",async()=>{await g.collection("batches").doc(e).collection("settings").doc("reminder").set({text:"",active:!1}),document.getElementById("reminder-section").style.display="none",y("Reminder cleared","success")}),document.getElementById("create-hw-btn").addEventListener("click",()=>{const n=document.getElementById("hw-modal-container");n.innerHTML=`
      <div class="modal-overlay">
        <div class="modal">
          <div class="modal-header">
            <h3>Create Homework</h3>
            <button class="modal-close" id="close-hw-create">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group mb-4">
              <label class="form-label">Title</label>
              <input type="text" class="form-input" id="hw-title" placeholder="e.g., Mechanics Problem Set 3" required />
            </div>
            <div class="form-group mb-4">
              <label class="form-label">Description</label>
              <textarea class="form-textarea" id="hw-desc" placeholder="Details about the homework..."></textarea>
            </div>
            <div class="form-group mb-4">
              <label class="form-label">Due Date</label>
              <input type="date" class="form-input" id="hw-due" />
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-hw">Cancel</button>
            <button class="btn btn-primary" id="save-hw">Create</button>
          </div>
        </div>
      </div>`,document.getElementById("close-hw-create").onclick=()=>n.innerHTML="",document.getElementById("cancel-hw").onclick=()=>n.innerHTML="",document.getElementById("save-hw").onclick=async()=>{const o=document.getElementById("hw-title").value.trim();if(!o){y("Enter a title","error");return}await g.collection("batches").doc(e).collection("homework").add({title:o,description:document.getElementById("hw-desc").value.trim(),dueDate:document.getElementById("hw-due").value||null,createdAt:firebase.firestore.FieldValue.serverTimestamp()}),y("Homework created","success"),n.innerHTML="",l()}});async function i(){const n=document.getElementById("hw-student-search").value.trim(),o=document.getElementById("hw-select").value;if(!n||!o)return;const d=document.getElementById("hw-student-result");d.innerHTML='<p style="color:var(--neutral-400);font-size:var(--fs-sm);">Searching...</p>';const u=await g.collection("users").where("registrationNo","==",n).where("alYear","==",e).limit(1).get();if(u.empty){d.innerHTML='<p style="color:var(--error-400);font-size:var(--fs-sm);">Student not found</p>';return}const p={uid:u.docs[0].id,...u.docs[0].data()},v=await g.collection("batches").doc(e).collection("homework").doc(o).collection("completions").doc(p.uid).get(),m=v.exists?v.data():null;d.innerHTML=`
      <div style="display:flex;align-items:center;gap:1rem;padding:1rem;background:var(--glass-bg);border-radius:var(--radius-md);border:1px solid var(--glass-border);">
        <div class="user-avatar" style="width:44px;height:44px;">${p.profilePhotoUrl?`<img src="${p.profilePhotoUrl}">`:(p.fullName||"?")[0]}</div>
        <div style="flex:1;">
          <div style="font-weight:600;">${p.fullName}</div>
          <div style="font-size:var(--fs-xs);color:var(--neutral-400);">${p.registrationNo} · ${p.stream}</div>
        </div>
        <div style="display:flex;align-items:center;gap:1rem;">
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:var(--fs-sm);">
            <input type="checkbox" id="hw-completed" ${m?.completed?"checked":""} style="width:18px;height:18px;accent-color:var(--success-500);">
            Completed
          </label>
          <div id="hw-stars">${de(m?.rating||0,!1,"hw-rating")}</div>
          <button class="btn btn-primary btn-sm" id="save-completion">Save</button>
        </div>
      </div>`,document.querySelectorAll("#hw-stars .star").forEach(b=>{b.addEventListener("click",()=>{const w=parseInt(b.dataset.value);document.querySelectorAll("#hw-stars .star").forEach((x,h)=>{x.classList.toggle("filled",h<w)})})}),document.getElementById("save-completion").addEventListener("click",async()=>{const b=document.getElementById("hw-completed").checked,w=document.querySelectorAll("#hw-stars .star.filled").length;await g.collection("batches").doc(e).collection("homework").doc(o).collection("completions").doc(p.uid).set({completed:b,rating:w,updatedAt:firebase.firestore.FieldValue.serverTimestamp()}),y("Completion saved","success")})}document.getElementById("hw-search-btn").addEventListener("click",i);let s;document.getElementById("hw-student-search").addEventListener("input",()=>{clearTimeout(s),s=setTimeout(i,500)}),document.getElementById("hw-select").addEventListener("change",i),await r(),await l()}async function pt(a){const e=f.get("selectedBatch");a.innerHTML=M("Video Lessons",`
    <div class="page-header">
      <div>
        <h1>🎬 Video Lessons</h1>
        <p class="page-header-subtitle">A/L ${e} Batch — Manage video content</p>
      </div>
      <button class="btn btn-primary" id="add-video-btn">+ Add Video</button>
    </div>
    <div class="grid-3" id="videos-grid">
      <div class="skeleton skeleton-card" style="height:200px;"></div>
    </div>
    <div id="video-modal-container"></div>
  `),T();let t=[];async function l(){try{t=(await g.collection("batches").doc(e).collection("videos").orderBy("createdAt","desc").get()).docs.map(i=>({id:i.id,...i.data()})),c()}catch(r){console.error("Videos load error:",r);const i=r.message?.includes("permission");document.getElementById("videos-grid").innerHTML=`<div style="grid-column:1/-1;padding:2rem;text-align:center;">
        <div style="font-size:2rem;margin-bottom:0.5rem;">${i?"🔒":"❌"}</div>
        <div style="font-size:var(--fs-sm);color:var(--error-400);font-weight:600;">${i?"Firestore Permission Denied":"Failed to load videos"}</div>
        ${i?'<p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-top:0.5rem;">Access Denied. Ensure your session is valid.</p>':""}
      </div>`}}function c(){const r=document.getElementById("videos-grid");if(t.length===0){r.innerHTML='<div class="empty-state" style="grid-column:1/-1;"><div class="empty-state-icon">🎬</div><div class="empty-state-title">No videos yet</div></div>';return}r.innerHTML=t.map(i=>{let s=null;const n=i.videoUrl||"";let o=null;if(n.includes("youtube.com/watch"))try{o=new URL(n).searchParams.get("v")}catch{}else n.includes("youtu.be/")?o=n.split("youtu.be/")[1]?.split("?")[0]:n.includes("youtube.com/embed/")?o=n.split("youtube.com/embed/")[1]?.split("?")[0]:n.includes("youtube.com/shorts/")?o=n.split("youtube.com/shorts/")[1]?.split("?")[0]:n.includes("youtube.com/live/")&&(o=n.split("youtube.com/live/")[1]?.split("?")[0]);return o&&(s=`https://img.youtube.com/vi/${o}/mqdefault.jpg`),`
      <div class="video-card" data-id="${i.id}">
        <div class="video-card-thumb" style="${s?`background-image:url('${s}');background-size:cover;background-position:center;`:""}">
          ${s?"":"🎬"}
          <div class="video-card-play">▶</div>
        </div>
        <div class="video-card-info">
          <div class="video-card-title">${i.title}</div>
          <div class="video-card-desc">${i.description||""}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;">
            <span style="font-size:var(--fs-xs);color:var(--neutral-500);">${i.category?`📂 ${i.category} · `:""}${_(i.createdAt)}</span>
            <div style="display:flex;gap:4px;">
              <button class="btn btn-ghost btn-sm delete-video" data-id="${i.id}">🗑️</button>
            </div>
          </div>
        </div>
      </div>`}).join(""),r.querySelectorAll(".delete-video").forEach(i=>{i.addEventListener("click",async s=>{s.stopPropagation(),await F("Delete this video?")&&(await g.collection("batches").doc(e).collection("videos").doc(i.dataset.id).delete(),y("Video deleted","success"),l())})}),r.querySelectorAll(".video-card").forEach(i=>{i.addEventListener("click",()=>{const s=t.find(p=>p.id===i.dataset.id);if(!s)return;const n=document.getElementById("video-modal-container");let o=null;const d=s.videoUrl||"";if(d.includes("youtube.com/watch"))try{o=new URL(d).searchParams.get("v")}catch{}else d.includes("youtu.be/")?o=d.split("youtu.be/")[1]?.split("?")[0]?.split("/")[0]:d.includes("youtube.com/embed/")?o=d.split("youtube.com/embed/")[1]?.split("?")[0]?.split("/")[0]:d.includes("youtube.com/shorts/")?o=d.split("youtube.com/shorts/")[1]?.split("?")[0]?.split("/")[0]:d.includes("youtube.com/live/")&&(o=d.split("youtube.com/live/")[1]?.split("?")[0]?.split("/")[0]);let u;if(o)u=`https://www.youtube.com/embed/${o}?rel=0&modestbranding=1&autoplay=1&fs=1`;else if(d.includes("drive.google.com")){const p=d.match(/\/d\/([a-zA-Z0-9_-]+)/);p?u=`https://drive.google.com/file/d/${p[1]}/preview`:u=d}else if(d.includes("vimeo.com")){const p=d.match(/vimeo\.com\/(\d+)/);p?u=`https://player.vimeo.com/video/${p[1]}?autoplay=1`:u=d}else if(d.includes("dailymotion.com")||d.includes("dai.ly")){const p=d.match(/(?:video\/|dai\.ly\/)([a-zA-Z0-9]+)/);p?u=`https://www.dailymotion.com/embed/video/${p[1]}?autoplay=1`:u=d}else u=d;n.innerHTML=`
        <div class="modal-overlay" id="admin-video-overlay">
          <div class="modal modal-lg" style="max-width:960px;">
            <div class="modal-header">
              <h3>▶ ${s.title}</h3>
              <button class="modal-close" id="close-admin-video">✕</button>
            </div>
            <div class="modal-body" style="padding:0;">
              <div style="position:relative;width:100%;padding-bottom:56.25%;background:#000;overflow:hidden;">
                <iframe
                  src="${u}"
                  style="position:absolute;inset:0;width:100%;height:100%;border:none;"
                  allowfullscreen
                  allow="autoplay; encrypted-media; fullscreen"
                ></iframe>
              </div>
            </div>
            <div class="modal-footer" style="justify-content:center;">
              <span style="font-size:var(--fs-xs);color:var(--neutral-500);">📺 My Physics · Admin Preview</span>
            </div>
          </div>
        </div>`,document.getElementById("close-admin-video").onclick=()=>n.innerHTML="",document.getElementById("admin-video-overlay").onclick=p=>{p.target===p.currentTarget&&(n.innerHTML="")}})})}document.getElementById("add-video-btn").addEventListener("click",()=>{const r=document.getElementById("video-modal-container");r.innerHTML=`
      <div class="modal-overlay">
        <div class="modal">
          <div class="modal-header">
            <h3>Add Video Lesson</h3>
            <button class="modal-close" id="close-video">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group mb-4">
              <label class="form-label">Title</label>
              <input type="text" class="form-input" id="video-title" placeholder="e.g., Mechanics — Newton's Laws" required />
            </div>
            <div class="form-group mb-4">
              <label class="form-label">Description</label>
              <textarea class="form-textarea" id="video-desc" placeholder="Brief description"></textarea>
            </div>
            <div class="form-group mb-4">
              <label class="form-label">Video URL</label>
              <input type="url" class="form-input" id="video-url" placeholder="Paste YouTube link here" required />
              <span style="font-size:var(--fs-xs);color:var(--neutral-500);margin-top:4px;display:block;">✅ Supported: YouTube, Google Drive, Vimeo, Dailymotion, any embed URL</span>
            </div>
            <div class="form-group mb-4">
              <label class="form-label">Category</label>
              <input type="text" class="form-input" id="video-category" placeholder="e.g., Mechanics, Waves, Electricity" />
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-video">Cancel</button>
            <button class="btn btn-primary" id="save-video">Add Video</button>
          </div>
        </div>
      </div>
    `,document.getElementById("close-video").onclick=()=>r.innerHTML="",document.getElementById("cancel-video").onclick=()=>r.innerHTML="",document.getElementById("save-video").onclick=async()=>{const i=document.getElementById("video-title").value.trim(),s=document.getElementById("video-url").value.trim();if(!i||!s){y("Please fill title and URL","error");return}await g.collection("batches").doc(e).collection("videos").add({title:i,description:document.getElementById("video-desc").value.trim(),videoUrl:s,category:document.getElementById("video-category").value.trim(),createdAt:firebase.firestore.FieldValue.serverTimestamp()}),y("Video added!","success"),r.innerHTML="",l()}}),await l()}async function vt(a){const e=f.get("selectedBatch");a.innerHTML=M("Articles",`
    <div class="page-header">
      <div>
        <h1>📰 Article Board</h1>
        <p class="page-header-subtitle">Physics articles & "Best Answers" — A/L ${e}</p>
      </div>
      <button class="btn btn-primary" id="create-article-btn">+ New Article</button>
    </div>
    <div class="grid-2" id="articles-grid">
      <div class="skeleton skeleton-card"></div>
    </div>
    <div id="article-modal-container"></div>
  `),T();let t=[];async function l(){try{t=(await g.collection("batches").doc(e).collection("articles").orderBy("createdAt","desc").get()).docs.map(s=>({id:s.id,...s.data()})),c()}catch(i){console.error("Articles load error:",i);const s=i.message?.includes("permission");document.getElementById("articles-grid").innerHTML=`<div style="grid-column:1/-1;padding:2rem;text-align:center;">
              <div style="font-size:2rem;margin-bottom:0.5rem;">${s?"🔒":"❌"}</div>
              <div style="font-size:var(--fs-sm);color:var(--error-400);font-weight:600;">${s?"Firestore Permission Denied":"Failed to load articles"}</div>
              ${s?'<p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-top:0.5rem;">Access Denied. Ensure your session is valid.</p>':""}
            </div>`}}function c(){const i=document.getElementById("articles-grid");if(t.length===0){i.innerHTML='<div class="empty-state" style="grid-column:1/-1;"><div class="empty-state-icon">📰</div><div class="empty-state-title">No articles yet</div></div>';return}i.innerHTML=t.map(s=>`
      <div class="article-card" data-id="${s.id}">
        <div class="article-card-title">${s.title}</div>
        <div class="article-card-excerpt">${fe(s.content,200)}</div>
        <div class="article-card-meta" style="display:flex;justify-content:space-between;align-items:center;">
          <span>${_(s.createdAt)}</span>
          <div style="display:flex;gap:4px;">
            <button class="btn btn-ghost btn-sm edit-article" data-id="${s.id}">✏️</button>
            <button class="btn btn-ghost btn-sm delete-article" data-id="${s.id}">🗑️</button>
          </div>
        </div>
      </div>
    `).join(""),i.querySelectorAll(".delete-article").forEach(s=>{s.addEventListener("click",async n=>{n.stopPropagation(),await F("Delete this article?")&&(await g.collection("batches").doc(e).collection("articles").doc(s.dataset.id).delete(),y("Article deleted","success"),l())})}),i.querySelectorAll(".edit-article").forEach(s=>{s.addEventListener("click",n=>{n.stopPropagation(),r(s.dataset.id)})})}function r(i=null){const s=i?t.find(o=>o.id===i):null,n=document.getElementById("article-modal-container");n.innerHTML=`
      <div class="modal-overlay">
        <div class="modal modal-lg">
          <div class="modal-header">
            <h3>${s?"Edit Article":"Create Article"}</h3>
            <button class="modal-close" id="close-article">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group mb-4">
              <label class="form-label">Title</label>
              <input type="text" class="form-input" id="article-title" value="${s?.title||""}" placeholder="Article title..." required />
            </div>
            <div class="form-group">
              <label class="form-label">Content</label>
              <textarea class="form-textarea" id="article-content" style="min-height:250px;" placeholder="Write your article content...">${s?.content||""}</textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-article">Cancel</button>
            <button class="btn btn-primary" id="save-article">${s?"Update":"Publish"}</button>
          </div>
        </div>
      </div>`,document.getElementById("close-article").onclick=()=>n.innerHTML="",document.getElementById("cancel-article").onclick=()=>n.innerHTML="",document.getElementById("save-article").onclick=async()=>{const o=document.getElementById("article-title").value.trim(),d=document.getElementById("article-content").value.trim();if(!o||!d){y("Fill in all fields","error");return}i?(await g.collection("batches").doc(e).collection("articles").doc(i).update({title:o,content:d,updatedAt:firebase.firestore.FieldValue.serverTimestamp()}),y("Article updated","success")):(await g.collection("batches").doc(e).collection("articles").add({title:o,content:d,createdAt:firebase.firestore.FieldValue.serverTimestamp()}),y("Article published!","success")),n.innerHTML="",l()}}document.getElementById("create-article-btn").addEventListener("click",()=>r()),await l()}async function gt(a){const e=f.get("selectedBatch");a.innerHTML=M("Q&A Oversight",`
    <div class="page-header">
      <div>
        <h1>❓ Q&A Oversight</h1>
        <p class="page-header-subtitle">View all doubt threads — A/L ${e}</p>
      </div>
    </div>
    <div class="tabs mb-6">
      <button class="tab active" data-tab="all" id="qa-tab-all">All</button>
      <button class="tab" data-tab="open" id="qa-tab-open">🟡 Open</button>
      <button class="tab" data-tab="resolved" id="qa-tab-resolved">🟢 Resolved</button>
    </div>
    <div id="qa-list">
      <div class="skeleton skeleton-card mb-4"></div>
    </div>
    <div id="qa-modal-container"></div>
  `),T();let t=[],l="all";async function c(){try{t=(await g.collection("batches").doc(e).collection("doubts").orderBy("createdAt","desc").get()).docs.map(n=>({id:n.id,...n.data()})),r()}catch(s){console.error("QA load error:",s);const n=s.message?.includes("permission");document.getElementById("qa-list").innerHTML=`<div style="padding:2rem;text-align:center;">
              <div style="font-size:2rem;margin-bottom:0.5rem;">${n?"🔒":"❌"}</div>
              <div style="font-size:var(--fs-sm);color:var(--error-400);font-weight:600;">${n?"Firestore Permission Denied":"Failed to load doubts"}</div>
              ${n?'<p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-top:0.5rem;">Access Denied. Ensure your session is valid.</p>':""}
            </div>`}}function r(){const s=l==="all"?t:t.filter(o=>o.status===l),n=document.getElementById("qa-list");if(s.length===0){n.innerHTML='<div class="empty-state"><div class="empty-state-icon">❓</div><div class="empty-state-title">No doubts found</div></div>';return}n.innerHTML=s.map(o=>`
      <div class="card mb-4 qa-item" data-id="${o.id}" style="cursor:pointer;">
        <div style="display:flex;justify-content:space-between;align-items:start;">
          <div style="flex:1;">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
              <span style="font-weight:600;">${o.studentName||"Student"}</span>
              <span class="badge ${o.status==="open"?"badge-warning":"badge-success"}">${o.status}</span>
            </div>
            <p style="font-size:var(--fs-sm);color:var(--neutral-300);margin-bottom:4px;">${o.text||""}</p>
            ${o.imageUrl?'<span style="font-size:var(--fs-xs);color:var(--cyan-400);">📎 Has attachment</span>':""}
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:var(--fs-xs);color:var(--neutral-500);white-space:nowrap;">${le(o.createdAt)}</span>
            <button class="btn btn-ghost btn-sm delete-doubt" data-id="${o.id}" title="Delete doubt" style="padding:4px 8px;">🗑️</button>
          </div>
        </div>
      </div>
    `).join(""),n.querySelectorAll(".qa-item").forEach(o=>{o.addEventListener("click",d=>{d.target.closest(".delete-doubt")||i(o.dataset.id)})}),n.querySelectorAll(".delete-doubt").forEach(o=>{o.addEventListener("click",async d=>{if(d.stopPropagation(),await F("Delete this doubt and all its replies?"))try{const u=await g.collection("batches").doc(e).collection("doubts").doc(o.dataset.id).collection("replies").get(),p=g.batch();u.docs.forEach(v=>p.delete(v.ref)),u.docs.length>0&&await p.commit(),await g.collection("batches").doc(e).collection("doubts").doc(o.dataset.id).delete(),y("Doubt deleted","success"),c()}catch(u){y("Failed to delete: "+u.message,"error")}})})}async function i(s){const n=t.find(v=>v.id===s);if(!n)return;const d=(await g.collection("batches").doc(e).collection("doubts").doc(s).collection("replies").orderBy("createdAt","asc").get()).docs.map(v=>v.data()),u=document.getElementById("qa-modal-container");u.innerHTML=`
      <div class="modal-overlay" id="qa-overlay">
        <div class="modal modal-lg">
          <div class="modal-header">
            <h3>Doubt Thread — ${n.studentName||"Student"}</h3>
            <button class="modal-close" id="close-qa">✕</button>
          </div>
          <div class="modal-body" style="max-height:50vh;overflow-y:auto;">
            <div class="qa-thread">
              <div class="qa-message student">
                <p>${n.text}</p>
                ${n.imageUrl?`<img src="${n.imageUrl}" alt="attachment">`:""}
                <div class="qa-message-meta">${X(n.createdAt)}</div>
              </div>
              ${d.map(v=>`
                <div class="qa-message ${v.authorRole==="student"?"student":"teacher"}">
                  <p>${v.text||""}</p>
                  ${v.imageUrl?`<img src="${v.imageUrl}" alt="attachment">`:""}
                  <div class="qa-message-meta">${v.authorRole==="student"?"🧑‍🎓 Student":v.authorRole==="admin"?"🛡️ Admin":"👨‍🏫 Instructor"} · ${X(v.createdAt)}</div>
                </div>
              `).join("")}
            </div>
          </div>
          <div style="padding:1rem 1.5rem;border-top:1px solid var(--glass-border);">
            <div class="form-group mb-3">
              <textarea class="form-textarea" id="reply-text" placeholder="Type your reply as admin..." style="min-height:80px;"></textarea>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <div style="margin-left:auto;display:flex;gap:8px;">
                ${n.status==="open"?'<button class="btn btn-success btn-sm" id="resolve-doubt">✓ Mark Resolved</button>':""}
                <button class="btn btn-secondary btn-sm" id="close-qa-2">Close</button>
                <button class="btn btn-primary btn-sm" id="send-reply">Send Reply</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `,document.getElementById("close-qa").onclick=()=>u.innerHTML="",document.getElementById("close-qa-2").onclick=()=>u.innerHTML="",document.getElementById("qa-overlay").onclick=v=>{v.target===v.currentTarget&&(u.innerHTML="")},document.getElementById("send-reply").addEventListener("click",async()=>{const v=document.getElementById("reply-text").value.trim();if(!v){y("Enter a reply","warning");return}const m=document.getElementById("send-reply");m.disabled=!0,m.innerHTML='<span class="spinner"></span>',await g.collection("batches").doc(e).collection("doubts").doc(s).collection("replies").add({text:v,imageUrl:"",authorUid:f.get("user").uid,authorRole:f.get("role"),createdAt:firebase.firestore.FieldValue.serverTimestamp()}),y("Reply sent","success"),i(s)});const p=document.getElementById("resolve-doubt");p&&p.addEventListener("click",async()=>{await g.collection("batches").doc(e).collection("doubts").doc(s).update({status:"resolved"}),n.status="resolved",y("Doubt marked as resolved","success"),i(s),r()})}document.querySelectorAll(".tabs .tab").forEach(s=>{s.addEventListener("click",()=>{document.querySelectorAll(".tabs .tab").forEach(n=>n.classList.remove("active")),s.classList.add("active"),l=s.dataset.tab,r()})}),await c()}async function bt(a){a.innerHTML=M("Contact Board",`
    <div class="page-header">
      <div>
        <h1>📞 Contact Board</h1>
        <p class="page-header-subtitle">Manage WhatsApp numbers and hotline details</p>
      </div>
    </div>
    <div class="card" style="max-width:600px;">
      <div class="form-group mb-4">
        <label class="form-label">WhatsApp Number 1</label>
        <input type="text" class="form-input" id="whatsapp1" placeholder="+94 7X XXX XXXX" />
      </div>
      <div class="form-group mb-4">
        <label class="form-label">WhatsApp Number 2 (optional)</label>
        <input type="text" class="form-input" id="whatsapp2" placeholder="+94 7X XXX XXXX" />
      </div>
      <div class="form-group mb-4">
        <label class="form-label">Hotline Number</label>
        <input type="text" class="form-input" id="hotline" placeholder="+94 XX XXX XXXX" />
      </div>
      <div class="form-group mb-6">
        <label class="form-label">Additional Info</label>
        <textarea class="form-textarea" id="contact-info" placeholder="Class schedule, address, etc."></textarea>
      </div>
      <button class="btn btn-primary" id="save-contact">💾 Save Contact Info</button>
    </div>
  `),T();try{const e=await g.collection("settings").doc("contact").get();if(e.exists){const t=e.data();document.getElementById("whatsapp1").value=t.whatsapp1||"",document.getElementById("whatsapp2").value=t.whatsapp2||"",document.getElementById("hotline").value=t.hotline||"",document.getElementById("contact-info").value=t.additionalInfo||""}}catch{}document.getElementById("save-contact").addEventListener("click",async()=>{const e=document.getElementById("save-contact");e.disabled=!0,e.innerHTML='<span class="spinner"></span> Saving...',await g.collection("settings").doc("contact").set({whatsapp1:document.getElementById("whatsapp1").value.trim(),whatsapp2:document.getElementById("whatsapp2").value.trim(),hotline:document.getElementById("hotline").value.trim(),additionalInfo:document.getElementById("contact-info").value.trim()}),y("Contact info saved","success"),e.disabled=!1,e.textContent="💾 Save Contact Info"})}async function yt(a){const e=f.get("selectedBatch");a.innerHTML=M("Flyers",`
    <div class="page-header">
      <div>
        <h1>📢 Dashboard Flyers</h1>
        <p class="page-header-subtitle">A/L ${e} Batch — Manage promotional flyers (Max 4)</p>
      </div>
      <button class="btn btn-primary" id="create-flyer-btn">+ Add Flyer</button>
    </div>
    
    <div class="table-container">
      <table class="data-table">
        <thead>
          <tr>
            <th style="width: 80px;">Order</th>
            <th style="width: 120px;">Image</th>
            <th>Title</th>
            <th>Link</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody id="flyers-tbody">
          <tr><td colspan="5" style="text-align:center;padding:2rem;">Loading...</td></tr>
        </tbody>
      </table>
    </div>

    <div id="flyer-modal-container"></div>
  `),T();let t=[];async function l(){try{t=(await g.collection("batches").doc(e).collection("flyers").orderBy("order").get()).docs.map(n=>({id:n.id,...n.data()}));const s=document.getElementById("create-flyer-btn");t.length>=4?(s.disabled=!0,s.title="Maximum 4 flyers reached"):(s.disabled=!1,s.title=""),c()}catch(i){console.error("Load flyers error:",i),document.getElementById("flyers-tbody").innerHTML='<tr><td colspan="5" style="text-align:center;color:var(--error-400);">Failed to load flyers</td></tr>'}}function c(){const i=document.getElementById("flyers-tbody");if(t.length===0){i.innerHTML='<tr><td colspan="5"><div class="empty-state"><div class="empty-state-icon">📢</div><div class="empty-state-title">No flyers yet</div><div class="empty-state-text">Click "+ Add Flyer" to create one</div></div></td></tr>';return}i.innerHTML=t.map((s,n)=>`
      <tr>
        <td style="font-weight: bold; color: var(--accent-400);">${s.order}</td>
        <td>
          <div style="width: 80px; height: 50px; background-image: url('${s.imageUrl}'); background-size: cover; background-position: center; border-radius: 4px; border: 1px solid var(--glass-border);"></div>
        </td>
        <td>${s.title||'<span style="color:var(--neutral-500);font-style:italic;">None</span>'}</td>
        <td>${s.link?`<a href="${s.link}" target="_blank" style="color:var(--cyan-400);text-decoration:none;">Link</a>`:'<span style="color:var(--neutral-500);font-style:italic;">None</span>'}</td>
        <td>
          <div style="display:flex;gap:4px;">
            <button class="btn btn-ghost btn-sm move-up" data-id="${s.id}" ${n===0?"disabled":""}>⬆️</button>
            <button class="btn btn-ghost btn-sm move-down" data-id="${s.id}" ${n===t.length-1?"disabled":""}>⬇️</button>
            <button class="btn btn-ghost btn-sm delete-flyer" data-id="${s.id}">🗑️</button>
          </div>
        </td>
      </tr>
    `).join(""),i.querySelectorAll(".move-up").forEach(s=>{s.addEventListener("click",async()=>{const n=s.dataset.id,o=t.findIndex(d=>d.id===n);o>0&&await r(t[o],t[o-1])})}),i.querySelectorAll(".move-down").forEach(s=>{s.addEventListener("click",async()=>{const n=s.dataset.id,o=t.findIndex(d=>d.id===n);o<t.length-1&&await r(t[o],t[o+1])})}),i.querySelectorAll(".delete-flyer").forEach(s=>{s.addEventListener("click",async()=>{await F("Delete this flyer?")&&(await g.collection("batches").doc(e).collection("flyers").doc(s.dataset.id).delete(),y("Flyer deleted","success"),l())})})}async function r(i,s){const n=g.batch(),o=g.collection("batches").doc(e).collection("flyers").doc(i.id),d=g.collection("batches").doc(e).collection("flyers").doc(s.id);n.update(o,{order:s.order}),n.update(d,{order:i.order});try{await n.commit(),l()}catch(u){y("Failed to reorder: "+u.message,"error")}}document.getElementById("create-flyer-btn").addEventListener("click",()=>{if(t.length>=4){y("Maximum of 4 flyers allowed. Please delete one first.","warning");return}const i=document.getElementById("flyer-modal-container");i.innerHTML=`
      <div class="modal-overlay" id="flyer-overlay">
        <div class="modal">
          <div class="modal-header">
            <h3>Add New Flyer</h3>
            <button class="modal-close" id="close-flyer-modal">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group mb-4">
              <label class="form-label">Image URL <span style="color:var(--error-400);">*</span></label>
              <input type="url" class="form-input" id="f-image" placeholder="https://example.com/image.jpg" required />
            </div>
            <div class="form-group mb-4">
              <label class="form-label">Title (Optional)</label>
              <input type="text" class="form-input" id="f-title" placeholder="e.g., Upcoming Seminar!" />
            </div>
            <div class="form-group mb-4">
              <label class="form-label">Link (Optional)</label>
              <input type="url" class="form-input" id="f-link" placeholder="https://example.com" />
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-flyer">Cancel</button>
            <button class="btn btn-primary" id="save-flyer">Add Flyer</button>
          </div>
        </div>
      </div>
    `;const s=()=>i.innerHTML="";document.getElementById("close-flyer-modal").onclick=s,document.getElementById("cancel-flyer").onclick=s,document.getElementById("flyer-overlay").onclick=n=>{n.target===n.currentTarget&&s()},document.getElementById("save-flyer").addEventListener("click",async()=>{const n=document.getElementById("f-image").value.trim(),o=document.getElementById("f-title").value.trim(),d=document.getElementById("f-link").value.trim();if(!n){y("Image URL is required","error");return}const u=document.getElementById("save-flyer");u.disabled=!0,u.innerHTML='<span class="spinner"></span> Saving...';const p=t.length>0?Math.max(...t.map(v=>v.order)):0;try{await g.collection("batches").doc(e).collection("flyers").add({imageUrl:n,title:o,link:d,order:p+1,createdAt:firebase.firestore.FieldValue.serverTimestamp()}),y("Flyer added!","success"),s(),l()}catch(v){y("Error: "+v.message,"error"),u.disabled=!1,u.innerHTML="Add Flyer"}})}),await l()}const ft="modulepreload",ht=function(a){return"/"+a},be={},wt=function(e,t,l){let c=Promise.resolve();if(t&&t.length>0){let o=function(d){return Promise.all(d.map(u=>Promise.resolve(u).then(p=>({status:"fulfilled",value:p}),p=>({status:"rejected",reason:p}))))};var i=o;document.getElementsByTagName("link");const s=document.querySelector("meta[property=csp-nonce]"),n=s?.nonce||s?.getAttribute("nonce");c=o(t.map(d=>{if(d=ht(d),d in be)return;be[d]=!0;const u=d.endsWith(".css"),p=u?'[rel="stylesheet"]':"";if(document.querySelector(`link[href="${d}"]${p}`))return;const v=document.createElement("link");if(v.rel=u?"stylesheet":ft,u||(v.as="script"),v.crossOrigin="",v.href=d,n&&v.setAttribute("nonce",n),document.head.appendChild(v),u)return new Promise((m,b)=>{v.addEventListener("load",m),v.addEventListener("error",()=>b(new Error(`Unable to preload CSS for ${d}`)))})}))}function r(s){const n=new Event("vite:preloadError",{cancelable:!0});if(n.payload=s,window.dispatchEvent(n),!n.defaultPrevented)throw s}return c.then(s=>{for(const n of s||[])n.status==="rejected"&&r(n.reason);return e().catch(r)})};async function xt(a){const e=f.get("user");f.get("userProfile"),a.innerHTML=M("Settings",`
    <div class="page-header">
      <div>
        <h1>⚙️ Account Settings</h1>
        <p class="page-header-subtitle">Manage your admin account credentials</p>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(400px,1fr));gap:1.5rem;">
      <!-- Change Email -->
      <div class="card">
        <h4 style="margin-bottom:1rem;">📧 Change Email</h4>
        <div class="form-group mb-4">
          <label class="form-label">Current Email</label>
          <div style="display:flex;align-items:center;gap:8px;">
            <input type="email" class="form-input" value="${e?.email||""}" disabled style="opacity:0.6;flex:1;" />
            <span style="font-size:var(--fs-xs);padding:4px 10px;border-radius:var(--radius-full);${e?.emailVerified?"background:var(--success-bg);color:var(--success-400);":"background:var(--warning-bg);color:var(--warning-400);"}">${e?.emailVerified?"✅ Verified":"⚠️ Not Verified"}</span>
          </div>
        </div>
        ${e?.emailVerified?`
        <div class="form-group mb-4">
          <label class="form-label">New Email</label>
          <input type="email" class="form-input" id="new-email" placeholder="Enter new email address" />
        </div>
        <div class="form-group mb-4">
          <label class="form-label">Current Password (to confirm)</label>
          <input type="password" class="form-input" id="email-confirm-password" placeholder="Enter current password" />
        </div>
        <button class="btn btn-primary" id="save-email-btn">Update Email</button>
        `:`
        <div style="background:var(--warning-bg);border:1px solid rgba(245,158,11,0.2);border-radius:var(--radius-md);padding:0.75rem;margin-bottom:1rem;">
          <p style="font-size:var(--fs-xs);color:var(--warning-400);">⚠️ You must verify your current email before changing it. Click the button below to receive a verification link.</p>
        </div>
        <button class="btn btn-primary" id="verify-email-btn">📧 Send Verification Email</button>
        `}
      </div>

      <!-- Change Password -->
      <div class="card">
        <h4 style="margin-bottom:1rem;">🔒 Change Password</h4>
        <div class="form-group mb-4">
          <label class="form-label">Current Password</label>
          <input type="password" class="form-input" id="current-password" placeholder="Enter current password" />
        </div>
        <div class="form-group mb-4">
          <label class="form-label">New Password</label>
          <input type="password" class="form-input" id="new-password" placeholder="Enter new password (min 6 characters)" />
        </div>
        <div class="form-group mb-4">
          <label class="form-label">Confirm New Password</label>
          <input type="password" class="form-input" id="confirm-password" placeholder="Re-enter new password" />
        </div>
        <button class="btn btn-primary" id="save-password-btn">Update Password</button>
      </div>

      <!-- System Operations -->
      <div class="card" style="grid-column: 1 / -1;">
        <h4 style="margin-bottom:1rem;">🛠️ System Operations (Stage 2)</h4>
        <p style="font-size:var(--fs-sm);color:var(--neutral-400);margin-bottom:1rem;">
          Migrate legacy tests to the new dynamic Exam Types system. This will preserve historical totals-only records.
        </p>
        <div style="display:flex; gap:1rem;">
           <button class="btn btn-secondary" id="migration-dry-run">🔍 Dry Run Migration</button>
           <button class="btn btn-primary" id="migration-execute">🚀 Execute Migration</button>
        </div>
        <div id="migration-log" style="margin-top:1rem; font-family:monospace; font-size:12px; background:var(--neutral-800); padding:1rem; border-radius:4px; max-height:200px; overflow-y:auto; display:none;"></div>
      </div>
    </div>
  `),T();const t=document.getElementById("verify-email-btn");t&&t.addEventListener("click",async()=>{t.disabled=!0,t.innerHTML='<span class="spinner"></span> Sending...';try{await we(),y("✅ Verification email sent to "+e.email+". Check your inbox and click the link, then refresh this page.","success")}catch(s){y("Error: "+s.message,"error")}t.disabled=!1,t.textContent="📧 Send Verification Email"});const l=document.getElementById("save-email-btn");l&&l.addEventListener("click",async()=>{const s=document.getElementById("new-email").value.trim(),n=document.getElementById("email-confirm-password").value;if(!s){y("Please enter a new email","error");return}if(!n){y("Please enter your current password to confirm","error");return}l.disabled=!0,l.innerHTML='<span class="spinner"></span> Updating...';try{const o=firebase.auth.EmailAuthProvider.credential(e.email,n);await e.reauthenticateWithCredential(o),await e.verifyBeforeUpdateEmail(s),y("✅ Verification email sent to "+s+". Check your inbox and click the link to complete the change.","success"),document.getElementById("new-email").value="",document.getElementById("email-confirm-password").value=""}catch(o){let d=o.message;o.code==="auth/wrong-password"&&(d="Current password is incorrect"),o.code==="auth/invalid-email"&&(d="Invalid email address"),o.code==="auth/email-already-in-use"&&(d="This email is already in use"),o.code==="auth/requires-recent-login"&&(d="Please sign out and sign in again before changing email"),y(d,"error")}l.disabled=!1,l.textContent="Update Email"}),document.getElementById("save-password-btn").addEventListener("click",async()=>{const s=document.getElementById("current-password").value,n=document.getElementById("new-password").value,o=document.getElementById("confirm-password").value;if(!s){y("Please enter your current password","error");return}if(!n||n.length<6){y("New password must be at least 6 characters","error");return}if(n!==o){y("New passwords do not match","error");return}const d=document.getElementById("save-password-btn");d.disabled=!0,d.innerHTML='<span class="spinner"></span> Updating...';try{const u=firebase.auth.EmailAuthProvider.credential(e.email,s);await e.reauthenticateWithCredential(u),await e.updatePassword(n),y("Password updated successfully!","success"),document.getElementById("current-password").value="",document.getElementById("new-password").value="",document.getElementById("confirm-password").value=""}catch(u){let p=u.message;u.code==="auth/wrong-password"&&(p="Current password is incorrect"),u.code==="auth/weak-password"&&(p="New password is too weak (min 6 characters)"),u.code==="auth/requires-recent-login"&&(p="Please sign out and sign in again before changing password"),y(p,"error")}d.disabled=!1,d.textContent="Update Password"});const c=document.getElementById("migration-log");function r(s){c.style.display="block",c.innerHTML+=`<div>${new Date().toLocaleTimeString()} - ${s}</div>`,c.scrollTop=c.scrollHeight}async function i(s){c.innerHTML="",r(`Starting ${s?"DRY RUN":"LIVE"} migration...`);try{const n={main:"Main Tests",mock:"Mock Tests",unit_paper:"Unit Paper Tests",full_paper:"Full Paper Tests"};r("Step 1: Discovering and mapping exam types...");const o={},{ExamService:d}=await wt(async()=>{const{ExamService:b}=await Promise.resolve().then(()=>et);return{ExamService:b}},void 0),u=await d.getAllExamTypes();for(const[b,w]of Object.entries(n)){let x=u.find(h=>h.canonicalName===w.toLowerCase().trim()||h.canonicalName===b);if(x)o[b]=x.id;else if(r(`Missing type '${w}'. ${s?"Would create":"Creating"}...`),s)o[b]="dry_run_id_"+b;else{const h=await d.createExamType(w);o[b]=h}}r("Step 2: Scanning all legacy tests...");const p=await g.collection("batches").get();let v=[],m={total:0,needsMigration:0,migrated:0};for(const b of p.docs){const w=await g.collection("batches").doc(b.id).collection("tests").get();for(const x of w.docs){m.total++;const h=x.data();h.category&&!h.typeId&&(m.needsMigration++,v.push({path:`batches/${b.id}/tests/${x.id}`,oldData:h,newTypeId:o[h.category]||h.category}))}}if(r(`Found ${m.total} total tests. ${m.needsMigration} need migration.`),m.needsMigration>0){r("Generating JSON backup of touched records...");const b=new Blob([JSON.stringify(v,null,2)],{type:"application/json"}),w=URL.createObjectURL(b),x=document.createElement("a");if(x.href=w,x.download=`myphysics_tests_migration_backup_${Date.now()}.json`,x.click(),URL.revokeObjectURL(w),s)r(`Dry run complete. Would have migrated ${m.needsMigration} records.`);else{r("Step 3: Updating records...");const h=g.batch();let k=0;for(const $ of v){const C=g.doc($.path);h.update(C,{typeId:$.newTypeId,legacyTotalsOnly:!0,status:"unconfirmed"}),k++,m.migrated++,k>=400&&(await h.commit(),k=0)}k>0&&await h.commit(),r(`Successfully migrated ${m.migrated} records.`)}}else r("No records need migration.")}catch(n){r("ERROR: "+n.message)}}document.getElementById("migration-dry-run").addEventListener("click",()=>i(!0)),document.getElementById("migration-execute").addEventListener("click",()=>i(!1))}async function Et(a){const e=f.get("selectedBatch");a.innerHTML=M("Dashboard",`
    <div class="page-header">
      <div>
        <h1>📊 Instructor Dashboard</h1>
        <p class="page-header-subtitle">A/L ${e} Batch</p>
      </div>
    </div>
    <div class="grid-3 mb-8">
      <div class="stat-card"><div class="stat-icon orange">⏳</div><div><div class="stat-value" id="stat-pending">—</div><div class="stat-label">Pending Approvals</div></div></div>
      <div class="stat-card"><div class="stat-icon cyan">❓</div><div><div class="stat-value" id="stat-doubts">—</div><div class="stat-label">Open Doubts</div></div></div>
      <div class="stat-card"><div class="stat-icon green">📚</div><div><div class="stat-value" id="stat-hw">—</div><div class="stat-label">Active Homework</div></div></div>
    </div>
    <div class="card">
      <h4 style="margin-bottom:1rem;">🔗 Quick Actions</h4>
      <div style="display:flex;gap:1rem;flex-wrap:wrap;">
        <a href="#/teacher/doubts" class="btn btn-primary">❓ View Doubts</a>
        <a href="#/teacher/students" class="btn btn-secondary">👥 Student Approvals</a>
        <a href="#/teacher/homework" class="btn btn-secondary">📚 Homework</a>
      </div>
    </div>
  `),T();try{const t=await g.collection("users").where("role","==","student").where("alYear","==",e).where("status","==","pending").get();document.getElementById("stat-pending").textContent=t.size;const l=await g.collection("batches").doc(e).collection("doubts").where("status","==","open").get();document.getElementById("stat-doubts").textContent=l.size;const c=await g.collection("batches").doc(e).collection("homework").get();document.getElementById("stat-hw").textContent=c.size}catch(t){console.error(t)}}async function kt(a){const e=f.get("selectedBatch");a.innerHTML=M("Students",`
    <div class="page-header">
      <div>
        <h1>👥 Student Approvals</h1>
        <p class="page-header-subtitle">A/L ${e} — Approve or reject pending registrations</p>
      </div>
    </div>
    <div class="search-bar mb-6" style="max-width:400px;">
      <span class="search-icon">🔍</span>
      <input type="text" placeholder="Search students..." id="teacher-student-search" />
    </div>
    <div id="pending-list"></div>
  `),T();let t=[];async function l(){t=(await g.collection("users").where("role","==","student").where("alYear","==",e).get()).docs.map(i=>({uid:i.id,...i.data()})),c()}function c(){const r=document.getElementById("teacher-student-search")?.value?.toLowerCase()||"";let i=t.filter(n=>n.status==="pending");t.filter(n=>n.status==="approved"),r&&(i=i.filter(n=>(n.fullName||"").toLowerCase().includes(r)));const s=document.getElementById("pending-list");if(i.length===0&&!r){s.innerHTML='<div class="empty-state"><div class="empty-state-icon">✅</div><div class="empty-state-title">No pending approvals</div><div class="empty-state-text">All students have been processed</div></div>';return}s.innerHTML=(i.length>0?`<h4 style="margin-bottom:1rem;">⏳ Pending (${i.length})</h4>`:"")+i.map(n=>`
      <div class="card mb-4" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;">
        <div style="display:flex;align-items:center;gap:12px;">
          <div class="user-avatar" style="width:44px;height:44px;">
            ${n.profilePhotoUrl?`<img src="${n.profilePhotoUrl}">`:q(n.fullName)}
          </div>
          <div>
            <div style="font-weight:600;">${n.fullName}</div>
            <div style="font-size:var(--fs-xs);color:var(--neutral-400);">${n.registrationNo} · ${n.stream} · ${n.district}</div>
          </div>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-success btn-sm approve-btn" data-uid="${n.uid}">✓ Approve</button>
          <button class="btn btn-danger btn-sm reject-btn" data-uid="${n.uid}">✕ Reject</button>
        </div>
      </div>
    `).join(""),s.querySelectorAll(".approve-btn").forEach(n=>{n.addEventListener("click",async()=>{await g.collection("users").doc(n.dataset.uid).update({status:"approved"}),y("Student approved","success");const o=t.find(d=>d.uid===n.dataset.uid);o&&(o.status="approved"),c()})}),s.querySelectorAll(".reject-btn").forEach(n=>{n.addEventListener("click",async()=>{await g.collection("users").doc(n.dataset.uid).update({status:"rejected"}),y("Student rejected","warning");const o=t.find(d=>d.uid===n.dataset.uid);o&&(o.status="rejected"),c()})})}document.getElementById("teacher-student-search").addEventListener("input",he(c,300)),await l()}async function $t(a){const e=f.get("selectedBatch");a.innerHTML=M("Doubt Inbox",`
    <div class="page-header">
      <div>
        <h1>❓ Doubt Inbox</h1>
        <p class="page-header-subtitle">A/L ${e} — View and respond to student doubts</p>
      </div>
    </div>
    <div class="tabs mb-6" id="doubt-tabs">
      <button class="tab active" data-tab="open">🟡 Open</button>
      <button class="tab" data-tab="resolved">🟢 Resolved</button>
    </div>
    <div id="doubts-list"></div>
    <div id="doubt-modal-container"></div>
  `),T();let t=[],l="open";async function c(){t=(await g.collection("batches").doc(e).collection("doubts").orderBy("createdAt","desc").get()).docs.map(n=>({id:n.id,...n.data()})),r()}function r(){const s=t.filter(o=>o.status===l),n=document.getElementById("doubts-list");if(s.length===0){n.innerHTML=`<div class="empty-state"><div class="empty-state-icon">${l==="open"?"🎉":"📭"}</div><div class="empty-state-title">${l==="open"?"No open doubts!":"No resolved doubts yet"}</div></div>`;return}n.innerHTML=s.map(o=>`
      <div class="card mb-4" style="cursor:pointer;" data-id="${o.id}">
        <div style="display:flex;justify-content:space-between;align-items:start;">
          <div style="flex:1;">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
              <span style="font-weight:600;">${o.studentName||"Student"}</span>
              <span class="badge ${o.status==="open"?"badge-warning":"badge-success"}">${o.status}</span>
            </div>
            <p style="font-size:var(--fs-sm);color:var(--neutral-300);">${o.text||""}</p>
            ${o.imageUrl?'<span style="font-size:var(--fs-xs);color:var(--cyan-400);">📎 Attachment</span>':""}
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:var(--fs-xs);color:var(--neutral-500);white-space:nowrap;">${le(o.createdAt)}</span>
            <button class="btn btn-ghost btn-sm delete-doubt" data-id="${o.id}" title="Delete doubt" style="padding:4px 8px;">🗑️</button>
          </div>
        </div>
      </div>
    `).join(""),n.querySelectorAll(".card[data-id]").forEach(o=>{o.addEventListener("click",d=>{d.target.closest(".delete-doubt")||i(o.dataset.id)})}),n.querySelectorAll(".delete-doubt").forEach(o=>{o.addEventListener("click",async d=>{if(d.stopPropagation(),await F("Delete this doubt and all its replies?"))try{const u=await g.collection("batches").doc(e).collection("doubts").doc(o.dataset.id).collection("replies").get(),p=g.batch();u.docs.forEach(v=>p.delete(v.ref)),u.docs.length>0&&await p.commit(),await g.collection("batches").doc(e).collection("doubts").doc(o.dataset.id).delete(),y("Doubt deleted","success"),c()}catch(u){y("Failed to delete: "+u.message,"error")}})})}async function i(s){const n=t.find(m=>m.id===s);if(!n)return;const d=(await g.collection("batches").doc(e).collection("doubts").doc(s).collection("replies").orderBy("createdAt","asc").get()).docs.map(m=>m.data()),u=document.getElementById("doubt-modal-container");u.innerHTML=`
      <div class="modal-overlay" id="doubt-overlay">
        <div class="modal modal-lg">
          <div class="modal-header">
            <h3>💬 ${n.studentName||"Student"}'s Doubt</h3>
            <button class="modal-close" id="close-doubt">✕</button>
          </div>
          <div class="modal-body" style="max-height:50vh;overflow-y:auto;">
            <div class="qa-thread">
              <div class="qa-message student">
                <p>${n.text}</p>
                ${n.imageUrl?`<img src="${n.imageUrl}" alt="attachment">`:""}
                <div class="qa-message-meta">🧑‍🎓 ${n.studentName} · ${X(n.createdAt)}</div>
              </div>
              ${d.map(m=>`
                <div class="qa-message ${m.authorRole==="student"?"student":"teacher"}">
                  <p>${m.text||""}</p>
                  ${m.imageUrl?`<img src="${m.imageUrl}" alt="attachment">`:""}
                  <div class="qa-message-meta">${m.authorRole==="student"?"🧑‍🎓":"👨‍🏫"} · ${X(m.createdAt)}</div>
                </div>
              `).join("")}
            </div>
          </div>
          <div style="padding:1rem 1.5rem;border-top:1px solid var(--glass-border);">
            <div class="form-group mb-3">
              <textarea class="form-textarea" id="reply-text" placeholder="Type your reply..." style="min-height:80px;"></textarea>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                📎 Attach Image
                <input type="file" id="reply-image" accept="image/*" style="display:none;" />
              </label>
              <span id="reply-image-name" style="font-size:var(--fs-xs);color:var(--neutral-400);"></span>
              <div style="margin-left:auto;display:flex;gap:8px;">
                ${n.status==="open"?'<button class="btn btn-success btn-sm" id="resolve-doubt">✓ Mark Resolved</button>':""}
                <button class="btn btn-primary btn-sm" id="send-reply">Send Reply</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;let p=null;document.getElementById("close-doubt").onclick=()=>u.innerHTML="",document.getElementById("doubt-overlay").onclick=m=>{m.target===m.currentTarget&&(u.innerHTML="")},document.getElementById("reply-image").onchange=m=>{p=m.target.files[0],document.getElementById("reply-image-name").textContent=p?.name||""},document.getElementById("send-reply").addEventListener("click",async()=>{const m=document.getElementById("reply-text").value.trim();if(!m){y("Enter a reply","warning");return}const b=document.getElementById("send-reply");b.disabled=!0,b.innerHTML='<span class="spinner"></span>',await g.collection("batches").doc(e).collection("doubts").doc(s).collection("replies").add({text:m,imageUrl:"",authorUid:f.get("user").uid,authorRole:f.get("role"),createdAt:firebase.firestore.FieldValue.serverTimestamp()}),y("Reply sent","success"),i(s)});const v=document.getElementById("resolve-doubt");v&&v.addEventListener("click",async()=>{await g.collection("batches").doc(e).collection("doubts").doc(s).update({status:"resolved"}),n.status="resolved",y("Doubt marked as resolved","success"),u.innerHTML="",r()})}document.querySelectorAll("#doubt-tabs .tab").forEach(s=>{s.addEventListener("click",()=>{document.querySelectorAll("#doubt-tabs .tab").forEach(n=>n.classList.remove("active")),s.classList.add("active"),l=s.dataset.tab,r()})}),await c()}async function It(a){const e=f.get("selectedBatch");a.innerHTML=M("Homework",`
    <div class="page-header">
      <div>
        <h1>📚 Homework Completion</h1>
        <p class="page-header-subtitle">Search student and mark homework as completed</p>
      </div>
    </div>
    <div class="card">
      <div class="filter-bar" style="margin-bottom:1.5rem;">
        <div class="form-group" style="flex:1;min-width:200px;">
          <label class="form-label">Student Registration No</label>
          <input type="text" class="form-input" id="t-hw-search" placeholder="Enter registration number..." />
        </div>
        <div class="form-group" style="min-width:200px;">
          <label class="form-label">Homework</label>
          <select class="form-select" id="t-hw-select"></select>
        </div>
        <button class="btn btn-primary" id="t-hw-search-btn" style="align-self:flex-end;">Search</button>
      </div>
      <div id="t-hw-result"></div>
    </div>
  `),T();const l=(await g.collection("batches").doc(e).collection("homework").orderBy("createdAt","desc").get()).docs.map(i=>({id:i.id,...i.data()}));document.getElementById("t-hw-select").innerHTML=l.map(i=>`<option value="${i.id}">${i.title}</option>`).join("");async function c(){const i=document.getElementById("t-hw-search").value.trim(),s=document.getElementById("t-hw-select").value;if(!i||!s)return;const n=document.getElementById("t-hw-result");n.innerHTML='<p class="text-muted" style="font-size:var(--fs-sm);">Searching...</p>';const o=await g.collection("users").where("registrationNo","==",i).where("alYear","==",e).limit(1).get();if(o.empty){n.innerHTML='<p style="color:var(--error-400);">Student not found</p>';return}const d={uid:o.docs[0].id,...o.docs[0].data()},u=await g.collection("batches").doc(e).collection("homework").doc(s).collection("completions").doc(d.uid).get(),p=u.exists?u.data():null;n.innerHTML=`
      <div style="display:flex;align-items:center;gap:1rem;padding:1rem;background:var(--glass-bg);border:1px solid var(--glass-border);border-radius:var(--radius-md);">
        <div class="user-avatar" style="width:44px;height:44px;">${d.profilePhotoUrl?`<img src="${d.profilePhotoUrl}">`:(d.fullName||"?")[0]}</div>
        <div style="flex:1;">
          <div style="font-weight:600;">${d.fullName}</div>
          <div style="font-size:var(--fs-xs);color:var(--neutral-400);">${d.stream} · ${d.district}</div>
        </div>
        <div style="display:flex;align-items:center;gap:1rem;">
          <label style="display:flex;align-items:center;gap:6px;font-size:var(--fs-sm);cursor:pointer;">
            <input type="checkbox" id="t-hw-done" ${p?.completed?"checked":""} style="width:18px;height:18px;accent-color:var(--success-500);">
            Done
          </label>
          <div id="t-hw-stars">${de(p?.rating||0,!1)}</div>
          <button class="btn btn-primary btn-sm" id="t-hw-save">Save</button>
        </div>
      </div>`,document.querySelectorAll("#t-hw-stars .star").forEach(v=>{v.addEventListener("click",()=>{const m=parseInt(v.dataset.value);document.querySelectorAll("#t-hw-stars .star").forEach((b,w)=>b.classList.toggle("filled",w<m))})}),document.getElementById("t-hw-save").addEventListener("click",async()=>{const v=document.getElementById("t-hw-done").checked,m=document.querySelectorAll("#t-hw-stars .star.filled").length;await g.collection("batches").doc(e).collection("homework").doc(s).collection("completions").doc(d.uid).set({completed:v,rating:m,updatedAt:firebase.firestore.FieldValue.serverTimestamp()}),y("Saved!","success")})}document.getElementById("t-hw-search-btn").addEventListener("click",c);let r;document.getElementById("t-hw-search").addEventListener("input",()=>{clearTimeout(r),r=setTimeout(c,500)}),document.getElementById("t-hw-select").addEventListener("change",c)}function $e(a){const e=`
    <div class="card" style="margin-bottom: 2rem;">
      <div class="card-header">
        <h3>Add Course Material</h3>
      </div>
      <div class="card-body">
        <form id="add-material-form" style="display:flex;gap:1rem;align-items:flex-end;flex-wrap:wrap;">
          <div class="form-group" style="flex:1;min-width:200px;">
            <label class="form-label">Material Name</label>
            <input type="text" id="mat-name" class="form-input" placeholder="e.g. Kinematics Notes Part 1" required>
          </div>
          <div class="form-group" style="flex:1;min-width:200px;">
            <label class="form-label">Month</label>
            <input type="text" id="mat-month" class="form-input" placeholder="e.g. January 2026" required>
          </div>
          <button type="submit" class="btn btn-primary" id="add-mat-btn">Add Material</button>
        </form>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3>Existing Materials</h3>
      </div>
      <div class="card-body">
        <div id="materials-list">
          <div class="text-center" style="padding:2rem;"><span class="spinner"></span> Loading...</div>
        </div>
      </div>
    </div>
  `;a.innerHTML=M("Manage Course Materials",e),T(),document.getElementById("add-material-form").addEventListener("submit",Lt),me()}async function Lt(a){a.preventDefault();const e=document.getElementById("mat-name").value.trim(),t=document.getElementById("mat-month").value.trim(),l=document.getElementById("add-mat-btn"),c=f.get("selectedBatch"),r=f.get("userProfile");if(!c){y("Please select a batch first","error");return}l.disabled=!0,l.innerHTML='<span class="spinner"></span> Adding...';try{await g.collection("batches").doc(c).collection("materials").add({name:e,month:t,createdBy:r.uid,creatorName:r.fullName,createdAt:firebase.firestore.FieldValue.serverTimestamp()}),document.getElementById("add-material-form").reset(),y("Material added successfully","success"),me()}catch(i){y("Failed to add: "+i.message,"error")}finally{l.disabled=!1,l.textContent="Add Material"}}async function me(){const a=document.getElementById("materials-list"),e=f.get("selectedBatch");if(!e){a.innerHTML='<div class="empty-state">No batch selected.</div>';return}try{const t=await g.collection("batches").doc(e).collection("materials").orderBy("createdAt","desc").get();if(t.empty){a.innerHTML='<div class="empty-state">No materials found for this batch.</div>';return}const l={};t.forEach(r=>{const i=r.data(),s=i.month||"Other";l[s]||(l[s]=[]),l[s].push({id:r.id,...i})});let c='<div style="display:flex;flex-direction:column;gap:1.5rem;">';for(const[r,i]of Object.entries(l))c+=`
        <div style="background:var(--glass-bg);border:1px solid var(--glass-border);border-radius:var(--radius-md);padding:1rem;">
          <h4 style="color:var(--primary-400);margin-bottom:0.75rem;border-bottom:1px solid var(--glass-border);padding-bottom:0.5rem;">${r}</h4>
          <div style="display:flex;flex-direction:column;gap:0.5rem;">
            ${i.map(s=>`
              <div style="display:flex;justify-content:space-between;align-items:center;padding:0.5rem;background:rgba(255,255,255,0.02);border-radius:var(--radius-sm);">
                <div>
                  <div style="font-weight:500;font-size:var(--fs-sm);">${s.name}</div>
                  <div style="font-size:var(--fs-xs);color:var(--neutral-500);">Added by ${s.creatorName||"Unknown"}</div>
                </div>
                <button class="btn btn-sm btn-danger delete-mat" data-id="${s.id}" title="Delete">🗑️</button>
              </div>
            `).join("")}
          </div>
        </div>
      `;c+="</div>",a.innerHTML=c,a.querySelectorAll(".delete-mat").forEach(r=>{r.addEventListener("click",async()=>{if(confirm("Delete this material entry?")){const i=r.dataset.id;r.disabled=!0;try{await g.collection("batches").doc(e).collection("materials").doc(i).delete(),y("Deleted successfully","success"),me()}catch(s){y("Failed to delete: "+s.message,"error"),r.disabled=!1}}})})}catch(t){a.innerHTML=`<div class="empty-state" style="color:var(--error-400);">Failed to load: ${t.message}</div>`}}async function Bt(a){const e=f.get("userProfile"),t=e?.alYear||f.get("selectedBatch");f.set("selectedBatch",t),a.innerHTML=M("Dashboard",`
    <div class="page-header">
      <div>
        <h1>🏠 Welcome, ${e?.fullName?.split(" ").pop()||"Student"}</h1>
        <p class="page-header-subtitle">A/L ${t} · ${e?.stream||""} · ${e?.district||""}</p>
      </div>
    </div>
    <div id="student-flyers"></div>
    <div id="student-reminder"></div>
    <div class="grid-4 mb-8">
      <div class="stat-card"><div class="stat-icon purple">📝</div><div><div class="stat-value" id="s-tests">—</div><div class="stat-label">Tests Taken</div></div></div>
      <div class="stat-card"><div class="stat-icon cyan">📚</div><div><div class="stat-value" id="s-hw">—</div><div class="stat-label">Homework</div></div></div>
      <div class="stat-card"><div class="stat-icon green">🎬</div><div><div class="stat-value" id="s-videos">—</div><div class="stat-label">Videos</div></div></div>
      <div class="stat-card"><div class="stat-icon orange">❓</div><div><div class="stat-value" id="s-doubts">—</div><div class="stat-label">My Doubts</div></div></div>
    </div>
    <div class="grid-2">
      <div class="card">
        <h4 style="margin-bottom:1rem;">📝 Recent Marks</h4>
        <div id="s-recent-marks"><p class="text-muted" style="font-size:var(--fs-sm);">Loading...</p></div>
      </div>
      <div class="card">
        <h4 style="margin-bottom:1rem;">📚 Upcoming Homework</h4>
        <div id="s-recent-hw"><p class="text-muted" style="font-size:var(--fs-sm);">Loading...</p></div>
      </div>
    </div>
    <div style="margin-top:2rem;display:flex;gap:1rem;flex-wrap:wrap;">
      <a href="#/student/leaderboard" class="btn btn-primary">🏆 Leaderboard</a>
      <a href="#/student/videos" class="btn btn-secondary">🎬 Videos</a>
      <a href="#/student/doubts" class="btn btn-secondary">❓ Ask a Doubt</a>
    </div>
  `),T();try{const l=await g.collection("batches").doc(t).collection("settings").doc("reminder").get();l.exists&&l.data().active&&(document.getElementById("student-reminder").innerHTML=`
        <div class="reminder-banner">
          <span class="reminder-banner-icon">📢</span>
          <span class="reminder-banner-text">${l.data().text}</span>
        </div>`);const r=(await g.collection("batches").doc(t).collection("flyers").orderBy("order").get()).docs.map(h=>h.data()),i=document.getElementById("student-flyers");if(r.length>0&&(i.innerHTML=`
        <div class="flyer-banner-container" id="flyer-carousel">
          ${r.map((h,k)=>`
            <div class="flyer-slide ${k===0?"active":""}" style="background-image: url('${h.imageUrl}');">
              ${h.title||h.link?`
                <div class="flyer-slide-content">
                  ${h.title?`<div class="flyer-slide-title">${h.title}</div>`:""}
                  ${h.link?`<a href="${h.link}" target="_blank" class="flyer-slide-link">Learn More</a>`:""}
                </div>
              `:""}
            </div>
          `).join("")}
        </div>
      `,r.length>1)){let h=0;const k=document.querySelectorAll("#flyer-carousel .flyer-slide");setInterval(()=>{k[h].classList.remove("active"),h=(h+1)%k.length,k[h].classList.add("active")},5e3)}const o=(await g.collection("batches").doc(t).collection("tests").get()).docs.map(h=>({id:h.id,ref:h.ref,...h.data()})).filter(h=>h.locked===!0);let d=0;for(const h of o)(await h.ref.collection("marks").doc(e.uid).get()).exists&&d++;document.getElementById("s-tests").textContent=d;const u=await g.collection("batches").doc(t).collection("homework").get();document.getElementById("s-hw").textContent=u.size;const p=await g.collection("batches").doc(t).collection("videos").get();document.getElementById("s-videos").textContent=p.size;const v=await g.collection("batches").doc(t).collection("doubts").where("studentUid","==",e.uid).get();document.getElementById("s-doubts").textContent=v.size;const m=document.getElementById("s-recent-marks");let b=[];for(const h of o){if(!h.name)continue;const k=await h.ref.collection("marks").doc(e.uid).get();k.exists&&b.push({testName:h.name,marks:k.data().marks})}b=b.slice(0,5),m.innerHTML=b.length===0?'<p class="text-muted" style="font-size:var(--fs-sm);">No marks yet</p>':b.map(h=>`
        <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--glass-border);">
          <span style="font-size:var(--fs-sm);">${h.testName}</span>
          <span style="font-weight:600;color:var(--accent-400);">${h.marks}</span>
        </div>`).join("");const w=document.getElementById("s-recent-hw"),x=u.docs.slice(0,5).map(h=>({id:h.id,...h.data()}));w.innerHTML=x.length===0?'<p class="text-muted" style="font-size:var(--fs-sm);">No homework assigned</p>':x.map(h=>`
        <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--glass-border);">
          <span style="font-size:var(--fs-sm);">${h.title}</span>
          <span style="font-size:var(--fs-xs);color:var(--neutral-500);">Due: ${_(h.dueDate)}</span>
        </div>`).join("")}catch(l){console.error(l)}}function Ie(a){const e=f.get("userProfile");a.innerHTML=M("My Profile",`
    <div class="page-header">
      <div>
        <h1>👤 My Profile</h1>
        <p class="page-header-subtitle">View and edit your information</p>
      </div>
    </div>
    <div class="grid-2" style="gap:2rem;">
      <!-- Profile Card -->
      <div class="card">
        <div style="text-align:center;margin-bottom:1.5rem;">
          <div style="position:relative;display:inline-block;">
            <div class="user-avatar" style="width:100px;height:100px;font-size:2rem;margin:0 auto 0.5rem;">${q(e?.fullName)}</div>
          </div>
          <h3 style="margin-top:0.5rem;">${e?.fullName||"—"}</h3>
          <p style="font-size:var(--fs-sm);color:var(--neutral-400);">${e?.email||""}</p>
          <span class="badge badge-success" style="margin-top:0.5rem;">Active Student</span>
        </div>
        <hr style="border-color:var(--glass-border);margin:1rem 0;">
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:1rem;">
          ${[["Registration No",e?.registrationNo],["A/L Year",e?.alYear],["Stream",e?.stream],["District",e?.district],["NIC",e?.nic]].map(([t,l])=>`
            <div>
              <div style="font-size:var(--fs-xs);color:var(--neutral-500);">${t}</div>
              <div style="font-size:var(--fs-sm);font-weight:600;color:var(--white);">${l||"—"}</div>
            </div>
          `).join("")}
        </div>
      </div>

      <!-- Edit Form -->
      <div>
        <div class="card mb-4">
          <h4 style="margin-bottom:1rem;">✏️ Edit Personal Info</h4>
          <div class="form-group mb-3">
            <label class="form-label">Full Name</label>
            <input type="text" class="form-input" id="edit-name" value="${e?.fullName||""}" />
          </div>
          <div class="form-row mb-3">
            <div class="form-group">
              <label class="form-label">School</label>
              <input type="text" class="form-input" id="edit-school" value="${e?.school||""}" />
            </div>
            <div class="form-group">
              <label class="form-label">Hometown</label>
              <input type="text" class="form-input" id="edit-hometown" value="${e?.hometown||""}" />
            </div>
          </div>
          <div class="form-row mb-3">
            <div class="form-group">
              <label class="form-label">Guardian Name</label>
              <input type="text" class="form-input" id="edit-guardian" value="${e?.guardianName||""}" />
            </div>
            <div class="form-group">
              <label class="form-label">Guardian Relation</label>
              <input type="text" class="form-input" id="edit-relation" value="${e?.guardianRelation||""}" />
            </div>
          </div>
          <div class="form-group mb-4">
            <label class="form-label">Guardian Contact</label>
            <input type="tel" class="form-input" id="edit-contact" value="${e?.guardianContact||""}" />
          </div>
          <button class="btn btn-primary" id="save-profile">💾 Save Changes</button>
        </div>

        <div class="card">
          <h4 style="margin-bottom:1rem;">🔒 Change Password</h4>
          <div class="form-group mb-3">
            <label class="form-label">Current Password</label>
            <input type="password" class="form-input" id="current-pw" placeholder="Enter current password" />
          </div>
          <div class="form-group mb-3">
            <label class="form-label">New Password</label>
            <input type="password" class="form-input" id="new-pw" placeholder="Min 6 characters" minlength="6" />
          </div>
          <div class="form-group mb-4">
            <label class="form-label">Confirm New Password</label>
            <input type="password" class="form-input" id="confirm-pw" placeholder="Re-enter new password" />
          </div>
          <button class="btn btn-secondary" id="change-pw-btn">🔑 Update Password</button>
        </div>
      </div>
    </div>
  `),T(),document.getElementById("save-profile").addEventListener("click",async()=>{const t=document.getElementById("save-profile");t.disabled=!0,t.innerHTML='<span class="spinner"></span> Saving...';try{const l={fullName:document.getElementById("edit-name").value.trim(),school:document.getElementById("edit-school").value.trim(),hometown:document.getElementById("edit-hometown").value.trim(),guardianName:document.getElementById("edit-guardian").value.trim(),guardianRelation:document.getElementById("edit-relation").value.trim(),guardianContact:document.getElementById("edit-contact").value.trim()};if(!l.fullName){y("Name cannot be empty","error"),t.disabled=!1,t.textContent="💾 Save Changes";return}await Ne(e.uid,l),y("Profile updated successfully!","success"),Ie(a)}catch(l){y(l.message,"error"),t.disabled=!1,t.textContent="💾 Save Changes"}}),document.getElementById("change-pw-btn").addEventListener("click",async()=>{const t=document.getElementById("current-pw").value,l=document.getElementById("new-pw").value,c=document.getElementById("confirm-pw").value;if(!t||!l){y("Please fill all password fields","error");return}if(l.length<6){y("New password must be at least 6 characters","error");return}if(l!==c){y("New passwords do not match","error");return}const r=document.getElementById("change-pw-btn");r.disabled=!0,r.innerHTML='<span class="spinner"></span> Updating...';try{await Re(t,l),y("Password changed successfully!","success"),document.getElementById("current-pw").value="",document.getElementById("new-pw").value="",document.getElementById("confirm-pw").value="",r.disabled=!1,r.textContent="🔑 Update Password"}catch(i){y(i.message,"error"),r.disabled=!1,r.textContent="🔑 Update Password"}})}const Mt=[{id:"main",label:"Main Tests",icon:"📄"},{id:"mock",label:"Mock Tests",icon:"📋"},{id:"unit_paper",label:"Unit Paper",icon:"📑"},{id:"full_paper",label:"Full Paper",icon:"📚"}];async function Tt(a){const e=f.get("userProfile"),t=e?.alYear;a.innerHTML=M("My Marks",`
    <div class="page-header">
      <h1>📝 My Marks</h1>
    </div>
    <div class="tabs mb-6" id="marks-tabs">
      ${Mt.map((r,i)=>`<button class="tab ${i===0?"active":""}" data-cat="${r.id}">${r.icon} ${r.label}</button>`).join("")}
    </div>
    <div id="marks-content">
      <div class="skeleton skeleton-card" style="height:200px;"></div>
    </div>
  `),T();let l="main";async function c(){const r=document.getElementById("marks-content");r.innerHTML='<div class="skeleton skeleton-card" style="height:200px;"></div>';try{const s=(await g.collection("batches").doc(t).collection("tests").get()).docs.map(o=>({id:o.id,ref:o.ref,...o.data()})).filter(o=>o.category===l&&o.locked===!0).sort((o,d)=>{const u=o.createdAt?.toMillis?o.createdAt.toMillis():0;return(d.createdAt?.toMillis?d.createdAt.toMillis():0)-u});if(s.length===0){r.innerHTML='<div class="empty-state"><div class="empty-state-icon">📝</div><div class="empty-state-title">No results available</div><div class="empty-state-text">Results will appear here once your teacher releases them</div></div>';return}let n=[];for(const o of s){const d=await g.collection("batches").doc(t).collection("tests").doc(o.id).collection("marks").doc(e.uid).get();n.push({name:o.name,marks:d.exists?d.data().marks:null})}r.innerHTML=`
      <div class="table-container">
        <table class="data-table">
          <thead><tr><th>#</th><th>Test Name</th><th>Marks</th></tr></thead>
          <tbody>
            ${n.map((o,d)=>`
              <tr>
                <td>${d+1}</td>
                <td>${o.name}</td>
                <td style="font-weight:700;color:${o.marks!==null?"var(--accent-400)":"var(--neutral-500)"};">
                  ${o.marks!==null?o.marks:"—"}
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
      ${n.some(o=>o.marks!==null)?`
        <div class="card mt-4" style="display:flex;gap:2rem;justify-content:center;">
          <div style="text-align:center;">
            <div style="font-size:var(--fs-xs);color:var(--neutral-500);">Average</div>
            <div style="font-size:var(--fs-2xl);font-weight:700;color:var(--accent-400);">
              ${(n.filter(o=>o.marks!==null).reduce((o,d)=>o+d.marks,0)/n.filter(o=>o.marks!==null).length).toFixed(1)}
            </div>
          </div>
          <div style="text-align:center;">
            <div style="font-size:var(--fs-xs);color:var(--neutral-500);">Highest</div>
            <div style="font-size:var(--fs-2xl);font-weight:700;color:var(--success-400);">
              ${Math.max(...n.filter(o=>o.marks!==null).map(o=>o.marks))}
            </div>
          </div>
          <div style="text-align:center;">
            <div style="font-size:var(--fs-xs);color:var(--neutral-500);">Tests</div>
            <div style="font-size:var(--fs-2xl);font-weight:700;color:var(--cyan-500);">
              ${n.filter(o=>o.marks!==null).length}
            </div>
          </div>
        </div>
      `:""}
    `}catch(i){console.error("Load marks error:",i),r.innerHTML='<div class="empty-state"><div class="empty-state-icon">❌</div><div class="empty-state-title">Failed to load marks</div></div>'}}document.querySelectorAll("#marks-tabs .tab").forEach(r=>{r.addEventListener("click",()=>{document.querySelectorAll("#marks-tabs .tab").forEach(i=>i.classList.remove("active")),r.classList.add("active"),l=r.dataset.cat,c()})}),await c()}const St=[{id:"main",label:"Main Tests"},{id:"mock",label:"Mock Tests"},{id:"unit_paper",label:"Unit Paper Tests"},{id:"full_paper",label:"Full Paper Tests"}];async function At(a){const e=f.get("userProfile"),t=e?.alYear;a.innerHTML=M("Leaderboard",`
    <div class="page-header"><h1>🏆 Leaderboard</h1></div>
    <div class="filter-bar">
      <div class="form-group">
        <label>Category *</label>
        <select class="form-select" id="lb-category">
          ${St.map((o,d)=>`<option value="${o.id}" ${d===0?"selected":""}>${o.label}</option>`).join("")}
        </select>
      </div>
      <div class="form-group">
        <label>Test</label>
        <select class="form-select" id="lb-test"><option value="__cumulative__">Cumulative Average</option></select>
      </div>
      <div class="form-group">
        <label>District</label>
        <select class="form-select" id="lb-district"><option value="">All Districts</option><option value="Matara">Matara</option><option value="Hambantota/Tangalle">Hambantota/Tangalle</option></select>
      </div>
      <div class="form-group">
        <label>Stream</label>
        <select class="form-select" id="lb-stream"><option value="">All Streams</option><option value="Mathematics">Mathematics</option><option value="Biology">Biology</option></select>
      </div>
      <button class="btn btn-primary" id="lb-apply" style="align-self:flex-end;">Apply</button>
    </div>
    <div class="card mb-6" style="text-align:center;" id="swing-bar-card">
      <h4 style="margin-bottom:0;">🏆 Top 3</h4>
      <p style="font-size:var(--fs-xs);color:var(--neutral-500);margin-bottom:0;">Top performers based on selected filters</p>
      <div class="swing-bar-container" id="lb-swing-bar"></div>
    </div>
    <div class="table-container">
      <table class="data-table">
        <thead><tr><th>Rank</th><th>Student</th><th>Stream</th><th>District</th><th>Marks / Avg</th></tr></thead>
        <tbody id="lb-tbody"><tr><td colspan="5" style="text-align:center;padding:2rem;">Select filters and click Apply</td></tr></tbody>
      </table>
    </div>
  `),T();let l=[],c=[];async function r(){l=(await g.collection("users").where("role","==","student").where("alYear","==",t).where("status","==","approved").get()).docs.map(d=>({uid:d.id,...d.data()}))}async function i(o){c=(await g.collection("batches").doc(t).collection("tests").get()).docs.map(v=>({id:v.id,...v.data()})).filter(v=>v.category===o&&v.locked===!0);const u=document.getElementById("lb-test"),p=u.value;u.innerHTML='<option value="__cumulative__">Cumulative Average</option>'+c.map(v=>`<option value="${v.id}">${v.name}</option>`).join(""),[...u.options].some(v=>v.value===p)&&(u.value=p)}async function s(){const o=document.getElementById("lb-category").value,d=document.getElementById("lb-test").value,u=document.getElementById("lb-district").value,p=document.getElementById("lb-stream").value;(c.length===0||c[0]?.category!==o)&&await i(o);let v={};d==="__cumulative__"?((await Promise.all(c.map(x=>g.collection("batches").doc(t).collection("tests").doc(x.id).collection("marks").get()))).forEach(x=>{x.docs.forEach(h=>{const k=h.data();v[h.id]||(v[h.id]={total:0,count:0,uid:h.id}),v[h.id].total+=k.marks||0,v[h.id].count+=1})}),Object.values(v).forEach(x=>{x.avg=x.count>0?x.total/x.count:0})):(await g.collection("batches").doc(t).collection("tests").doc(d).collection("marks").get()).docs.forEach(x=>{v[x.id]={total:x.data().marks||0,count:1,avg:x.data().marks||0,uid:x.id}});let m=Object.values(v).map(w=>{const x=l.find(h=>h.uid===w.uid);return x?{...x,avgMarks:Math.round(w.avg*100)/100}:null}).filter(Boolean);m.sort((w,x)=>x.avgMarks-w.avgMarks),u&&(m=m.filter(w=>w.district===u)),p&&(m=m.filter(w=>w.stream===p)),n(m.slice(0,3));const b=document.getElementById("lb-tbody");if(m.length===0){b.innerHTML='<tr><td colspan="5"><div class="empty-state" style="padding:1rem;"><p class="text-muted">No rankings available</p></div></td></tr>';return}b.innerHTML=m.map((w,x)=>{const h=w.uid===e.uid;return`<tr class="${h?"highlight":""}">
        <td><span style="font-weight:700;${x===0?"color:var(--gold)":x===1?"color:var(--silver)":x===2?"color:var(--bronze)":""}">${x<3?["🥇","🥈","🥉"][x]:"#"+(x+1)}</span></td>
        <td><div style="display:flex;align-items:center;gap:10px;">
          <div class="user-avatar" style="width:32px;height:32px;font-size:0.65rem;">${w.profilePhotoUrl?`<img src="${w.profilePhotoUrl}">`:q(w.fullName)}</div>
          <span style="font-weight:${h?"700":"500"};${h?"color:var(--cyan-400);":""}">${w.fullName} ${h?"(You)":""}</span>
        </div></td>
        <td>${w.stream}</td>
        <td>${w.district}</td>
        <td style="font-weight:700;color:var(--white);">${w.avgMarks}</td>
      </tr>`}).join("")}function n(o){const d=document.getElementById("lb-swing-bar");if(o.length===0){d.innerHTML='<p style="color:var(--neutral-500);padding:2rem;">No data</p>';return}if(o.length===1){const b=o[0];d.innerHTML=`
            <div class="swing-bar-item gold" style="--delay:0.1s">
              ${b.profilePhotoUrl?`<img src="${b.profilePhotoUrl}" class="swing-bar-avatar" style="--delay:0.1s">`:`<div class="swing-bar-avatar" style="--delay:0.1s;display:flex;align-items:center;justify-content:center;background:var(--gradient-primary);font-weight:700;font-size:1.2rem;">${q(b.fullName)}</div>`}
              <div class="swing-bar-name" style="--delay:0.1s">${b.fullName}</div>
              <div class="swing-bar-rank" style="--delay:0.1s">${b.avgMarks} marks</div>
              <div style="font-size:0.7rem;color:var(--neutral-400);--delay:0.1s">📍 ${b.district||""}</div>
              <div class="swing-bar-bar" style="--delay:0.1s"><span class="swing-bar-crown">👑</span>1st</div>
            </div>`;return}if(o.length===2){const b=[o[1],o[0]],w=["silver","gold"],x=["2nd","1st"],h=["0.3s","0.1s"];d.innerHTML=b.map((k,$)=>`
            <div class="swing-bar-item ${w[$]}" style="--delay:${h[$]}">
              ${k.profilePhotoUrl?`<img src="${k.profilePhotoUrl}" class="swing-bar-avatar" style="--delay:${h[$]}">`:`<div class="swing-bar-avatar" style="--delay:${h[$]};display:flex;align-items:center;justify-content:center;background:var(--gradient-primary);font-weight:700;font-size:1.2rem;">${q(k.fullName)}</div>`}
              <div class="swing-bar-name" style="--delay:${h[$]}">${k.fullName}</div>
              <div class="swing-bar-rank" style="--delay:${h[$]}">${k.avgMarks} marks</div>
              <div style="font-size:0.7rem;color:var(--neutral-400);--delay:${h[$]}">📍 ${k.district||""}</div>
              <div class="swing-bar-bar" style="--delay:${h[$]}">${w[$]==="gold"?'<span class="swing-bar-crown">👑</span>':""}${x[$]}</div>
            </div>
            `).join("");return}const u=[o[1],o[0],o[2]],p=["silver","gold","bronze"],v=["2nd","1st","3rd"],m=["0.3s","0.1s","0.5s"];d.innerHTML=u.map((b,w)=>`
        <div class="swing-bar-item ${p[w]}" style="--delay:${m[w]}">
          ${b.profilePhotoUrl?`<img src="${b.profilePhotoUrl}" class="swing-bar-avatar" style="--delay:${m[w]}">`:`<div class="swing-bar-avatar" style="--delay:${m[w]};display:flex;align-items:center;justify-content:center;background:var(--gradient-primary);font-weight:700;font-size:1.2rem;">${q(b.fullName)}</div>`}
          <div class="swing-bar-name" style="--delay:${m[w]}">${b.fullName}</div>
          <div class="swing-bar-rank" style="--delay:${m[w]}">${b.avgMarks} marks</div>
          <div style="font-size:0.7rem;color:var(--neutral-400);--delay:${m[w]}">📍 ${b.district||""}</div>
          <div class="swing-bar-bar" style="--delay:${m[w]}">${p[w]==="gold"?'<span class="swing-bar-crown">👑</span>':""}${v[w]}</div>
        </div>
        `).join("")}document.getElementById("lb-apply").addEventListener("click",s),document.getElementById("lb-category").addEventListener("change",async o=>{await i(o.target.value),s()}),document.getElementById("lb-test").addEventListener("change",s),document.getElementById("lb-district").addEventListener("change",s),document.getElementById("lb-stream").addEventListener("change",s),await r(),await i("main"),s()}async function Ht(a){const e=f.get("userProfile"),t=e?.alYear;a.innerHTML=M("Homework",`
    <div class="page-header"><h1>📚 My Homework</h1></div>
    <div id="s-hw-reminder"></div>
    <div id="hw-list"><div class="skeleton skeleton-card mb-4"></div></div>
  `),T();try{const l=await g.collection("batches").doc(t).collection("settings").doc("reminder").get();l.exists&&l.data().active&&(document.getElementById("s-hw-reminder").innerHTML=`
        <div class="reminder-banner"><span class="reminder-banner-icon">📢</span><span class="reminder-banner-text">${l.data().text}</span></div>`);const c=await g.collection("batches").doc(t).collection("homework").orderBy("createdAt","desc").get(),r=document.getElementById("hw-list");if(c.empty){r.innerHTML='<div class="empty-state"><div class="empty-state-icon">📚</div><div class="empty-state-title">No homework assigned</div></div>';return}let i="";for(const s of c.docs){const n=s.data(),o=await s.ref.collection("completions").doc(e.uid).get(),d=o.exists?o.data():null,u=d?.completed,p=d?.rating||0;i+=`
        <div class="homework-card mb-4">
          <div class="homework-status-icon ${u?"done":"pending"}">${u?"✅":"⏳"}</div>
          <div style="flex:1;">
            <h4 style="font-size:var(--fs-base);">${n.title}</h4>
            <p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-top:2px;">${n.description||""}</p>
            <div style="display:flex;align-items:center;gap:1rem;margin-top:6px;">
              <span style="font-size:var(--fs-xs);color:var(--neutral-500);">Due: ${_(n.dueDate)}</span>
              ${p>0?`<span style="font-size:var(--fs-xs);">Quality: ${de(p,!0)}</span>`:""}
            </div>
          </div>
          <span class="badge ${u?"badge-success":"badge-warning"}">${u?"Completed":"Pending"}</span>
        </div>`}r.innerHTML=i}catch(l){console.error(l)}}function Le(a){if(!a)return null;let e=null;if(a.includes("youtube.com/watch"))try{e=new URL(a).searchParams.get("v")}catch{}else a.includes("youtu.be/")?e=a.split("youtu.be/")[1]?.split("?")[0]?.split("/")[0]:a.includes("youtube.com/embed/")?e=a.split("youtube.com/embed/")[1]?.split("?")[0]?.split("/")[0]:a.includes("youtube.com/shorts/")?e=a.split("youtube.com/shorts/")[1]?.split("?")[0]?.split("/")[0]:a.includes("youtube.com/live/")&&(e=a.split("youtube.com/live/")[1]?.split("?")[0]?.split("/")[0]);return e}function Ct(a){const e=new URLSearchParams({rel:"0",modestbranding:"1",showinfo:"0",fs:"1",disablekb:"0",iv_load_policy:"3",cc_load_policy:"0",playsinline:"1",autoplay:"1",controls:"1"});return`https://www.youtube.com/embed/${a}?${e.toString()}`}function Pt(a){if(a.includes("drive.google.com")){const e=a.match(/\/d\/([a-zA-Z0-9_-]+)/);if(e)return`https://drive.google.com/file/d/${e[1]}/preview`}if(a.includes("vimeo.com")){const e=a.match(/vimeo\.com\/(\d+)/);if(e)return`https://player.vimeo.com/video/${e[1]}?autoplay=1`}if(a.includes("dailymotion.com")||a.includes("dai.ly")){const e=a.match(/(?:video\/|dai\.ly\/)([a-zA-Z0-9]+)/);if(e)return`https://www.dailymotion.com/embed/video/${e[1]}?autoplay=1`}return a}function zt(a){const e=Le(a);return e?`https://img.youtube.com/vi/${e}/hqdefault.jpg`:null}async function Nt(a){const e=f.get("userProfile"),t=e?.alYear;a.innerHTML=M("Video Lessons",`
    <div class="page-header"><h1>🎬 Video Lessons</h1></div>
    <div class="grid-3" id="s-videos-grid"><div class="skeleton skeleton-card" style="height:200px;"></div></div>
    <div id="video-player-modal"></div>
    <style>
      /* Watermark — covers full video, rotated text */
      .video-watermark {
        position: absolute; inset: 0; z-index: 5; pointer-events: none;
        display: flex; align-items: center; justify-content: center;
        font-size: 1.1rem; color: rgba(255,255,255,0.07); font-weight: 700;
        text-transform: uppercase; letter-spacing: 4px;
        transform: rotate(-25deg); user-select: none;
        overflow: hidden; white-space: nowrap;
      }
      /* Repeating watermark tiles for full coverage */
      .video-watermark-tiled {
        position: absolute; inset: -50%; z-index: 5; pointer-events: none;
        display: flex; flex-wrap: wrap; align-items: center; justify-content: center;
        gap: 40px; transform: rotate(-30deg); user-select: none; overflow: hidden;
      }
      .video-watermark-tiled span {
        font-size: 0.75rem; color: rgba(255,255,255,0.05); font-weight: 700;
        text-transform: uppercase; letter-spacing: 3px; white-space: nowrap;
      }
      /* Block selection / drag */
      .video-protected {
        -webkit-user-select: none; user-select: none;
        -webkit-touch-callout: none;
        -webkit-user-drag: none;
      }
      .video-protected iframe { pointer-events: auto; }
      /* Cover YouTube "Watch on YouTube" at top-right */
      .yt-block-top {
        position: absolute; top: 0; right: 0; z-index: 10;
        width: 200px; height: 45px;
        background: transparent; pointer-events: auto; cursor: default;
      }
      /* Cover Share / Copy link at bottom-right */
      .yt-block-share {
        position: absolute; bottom: 0; right: 0; z-index: 10;
        width: 130px; height: 55px;
        background: transparent; pointer-events: auto; cursor: default;
      }
      /* Cover YouTube logo at bottom-left */
      .yt-block-logo {
        position: absolute; bottom: 0; left: 0; z-index: 10;
        width: 130px; height: 40px;
        background: transparent; pointer-events: auto; cursor: default;
      }
      /* Screen record deterrent — flashing warning on visibility loss */
      .sr-warning {
        position: fixed; inset: 0; z-index: 99999;
        background: rgba(0,0,0,0.95);
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        color: #ff4444; font-size: 1.5rem; font-weight: 700; text-align: center;
      }
      /* Print block */
      @media print { body { display: none !important; } }
    </style>
  `),T();const c=(await g.collection("batches").doc(t).collection("videos").orderBy("createdAt","desc").get()).docs.map(d=>({id:d.id,...d.data()})),r=document.getElementById("s-videos-grid");if(c.length===0){r.innerHTML='<div class="empty-state" style="grid-column:1/-1;"><div class="empty-state-icon">🎬</div><div class="empty-state-title">No videos available</div></div>';return}r.innerHTML=c.map(d=>{const u=zt(d.videoUrl),p=d.duration||"";return`
    <div class="video-card" data-id="${d.id}">
      <div class="video-card-thumb" style="${u?`background-image:url('${u}');background-size:cover;background-position:center;`:""}">
        ${u?"":"🎬"}
        <div class="video-card-play">▶</div>
        ${p?`<span style="position:absolute;bottom:6px;right:6px;background:rgba(0,0,0,0.8);color:#fff;padding:2px 6px;border-radius:4px;font-size:0.7rem;font-weight:600;">${p}</span>`:""}
      </div>
      <div class="video-card-info">
        <div class="video-card-title">${d.title}</div>
        <div class="video-card-desc">${d.description||""}</div>
        <div style="font-size:var(--fs-xs);color:var(--neutral-500);margin-top:6px;">${d.category?`📂 ${d.category} · `:""}${_(d.createdAt)}</div>
      </div>
    </div>`}).join("");function i(d){let u="";for(let p=0;p<50;p++)u+=`<span>${d}</span>`;return u}r.querySelectorAll(".video-card").forEach(d=>{d.addEventListener("click",()=>{const u=c.find(x=>x.id===d.dataset.id);if(!u)return;const p=document.getElementById("video-player-modal"),v=Le(u.videoUrl),m=(e.fullName||"")+" · "+(e.registrationNo||"");let b,w=!1;v?(b=Ct(v),w=!0):b=Pt(u.videoUrl),p.innerHTML=`
      <div class="modal-overlay" id="video-overlay" oncontextmenu="return false;">
        <div class="modal modal-lg" style="max-width:960px;">
          <div class="modal-header">
            <h3>▶ ${u.title}</h3>
            <button class="modal-close" id="close-video-player">✕</button>
          </div>
          <div class="modal-body" style="padding:0;">
            <div class="video-protected" style="position:relative;width:100%;padding-bottom:56.25%;background:#000;overflow:hidden;" oncontextmenu="return false;">
              <iframe
                src="${b}"
                style="position:absolute;inset:0;width:100%;height:100%;border:none;"
                allowfullscreen
                allow="autoplay; encrypted-media; fullscreen"
              ></iframe>
              <div class="video-watermark">${m}</div>
              <div class="video-watermark-tiled">${i(m)}</div>
              ${w?`
              <div class="yt-block-top"></div>
              <div class="yt-block-share"></div>
              <div class="yt-block-logo"></div>
              `:""}
            </div>
          </div>
          <div class="modal-footer" style="justify-content:center;">
            <span style="font-size:var(--fs-xs);color:var(--neutral-500);">📺 My Physics · Protected Stream</span>
          </div>
        </div>
      </div>`,document.getElementById("close-video-player").onclick=()=>p.innerHTML="",document.getElementById("video-overlay").onclick=x=>{x.target===x.currentTarget&&(p.innerHTML="")}})}),a.addEventListener("contextmenu",d=>d.preventDefault());const s=d=>{if(d.ctrlKey&&(d.key==="s"||d.key==="S"||d.key==="u"||d.key==="U")||d.ctrlKey&&d.shiftKey&&(d.key==="I"||d.key==="i"||d.key==="J"||d.key==="j")||d.key==="F12"||d.key==="PrintScreen")return d.preventDefault(),!1};document.addEventListener("keydown",s);let n=null;const o=()=>{const d=document.getElementById("video-player-modal");!d||!d.innerHTML||(document.hidden?n||(n=document.createElement("div"),n.className="sr-warning",n.innerHTML=`
          <div style="font-size:3rem;margin-bottom:1rem;">🚫</div>
          <div>Screen Recording Detected</div>
          <div style="font-size:0.9rem;color:#aaa;margin-top:0.5rem;">Video playback paused for security</div>
        `,document.body.appendChild(n)):n&&(n.remove(),n=null))};document.addEventListener("visibilitychange",o),window.addEventListener("beforeprint",d=>d.preventDefault())}async function Rt(a){const t=f.get("userProfile")?.alYear;a.innerHTML=M("Articles",`
    <div class="page-header"><h1>📰 Physics Articles</h1></div>
    <div class="grid-2" id="s-articles-grid"><div class="skeleton skeleton-card"></div></div>
    <div id="article-reader-modal"></div>
  `),T();const c=(await g.collection("batches").doc(t).collection("articles").orderBy("createdAt","desc").get()).docs.map(i=>({id:i.id,...i.data()})),r=document.getElementById("s-articles-grid");if(c.length===0){r.innerHTML='<div class="empty-state" style="grid-column:1/-1;"><div class="empty-state-icon">📰</div><div class="empty-state-title">No articles yet</div></div>';return}r.innerHTML=c.map(i=>`
    <div class="article-card" data-id="${i.id}">
      <div class="article-card-title">${i.title}</div>
      <div class="article-card-excerpt">${fe(i.content,200)}</div>
      <div class="article-card-meta">${_(i.createdAt)}</div>
    </div>
  `).join(""),r.querySelectorAll(".article-card").forEach(i=>{i.addEventListener("click",()=>{const s=c.find(o=>o.id===i.dataset.id);if(!s)return;const n=document.getElementById("article-reader-modal");n.innerHTML=`
        <div class="modal-overlay" id="article-overlay">
          <div class="modal modal-lg">
            <div class="modal-header">
              <h3>${s.title}</h3>
              <button class="modal-close" id="close-article-reader">✕</button>
            </div>
            <div class="modal-body">
              <div style="font-size:var(--fs-xs);color:var(--neutral-500);margin-bottom:1rem;">${_(s.createdAt)}</div>
              <div style="line-height:1.8;color:var(--neutral-200);white-space:pre-wrap;font-size:var(--fs-base);">${s.content}</div>
            </div>
            <div class="modal-footer"><button class="btn btn-secondary" id="close-article-2">Close</button></div>
          </div>
        </div>`,document.getElementById("close-article-reader").onclick=()=>n.innerHTML="",document.getElementById("close-article-2").onclick=()=>n.innerHTML="",document.getElementById("article-overlay").onclick=o=>{o.target===o.currentTarget&&(n.innerHTML="")}})})}async function Dt(a){const e=f.get("userProfile"),t=e?.alYear;a.innerHTML=M("Ask a Doubt",`
    <div class="page-header">
      <div>
        <h1>❓ Ask a Doubt</h1>
        <p class="page-header-subtitle">Submit your questions and view replies from instructors</p>
      </div>
    </div>
    <div class="card mb-6">
      <h4 style="margin-bottom:1rem;">📝 Submit New Doubt</h4>
      <div class="form-group mb-4">
        <textarea class="form-textarea" id="doubt-text" placeholder="Type your question or doubt here..."></textarea>
      </div>
      <div style="display:flex;align-items:center;gap:1rem;">
        <button class="btn btn-primary" id="submit-doubt" style="margin-left:auto;">Submit Doubt</button>
      </div>
    </div>
    <h4 style="margin-bottom:1rem;">📜 My Doubt History</h4>
    <div id="doubts-history"><div class="skeleton skeleton-card mb-4"></div></div>
    <div id="doubt-thread-modal"></div>
  `),T(),document.getElementById("submit-doubt").addEventListener("click",async()=>{const i=document.getElementById("doubt-text").value.trim();if(!i){y("Enter your question","warning");return}const s=document.getElementById("submit-doubt");s.disabled=!0,s.innerHTML='<span class="spinner"></span> Submitting...';try{await g.collection("batches").doc(t).collection("doubts").add({studentUid:e.uid,studentName:e.fullName,text:i,imageUrl:"",status:"open",createdAt:firebase.firestore.FieldValue.serverTimestamp()}),y("Doubt submitted! Your instructor will reply soon.","success"),document.getElementById("doubt-text").value="",s.disabled=!1,s.textContent="Submit Doubt",c()}catch(n){y("Failed to submit: "+n.message,"error"),s.disabled=!1,s.textContent="Submit Doubt"}});let l=[];async function c(){try{l=(await g.collection("batches").doc(t).collection("doubts").where("studentUid","==",e.uid).get()).docs.map(n=>({id:n.id,...n.data()})).sort((n,o)=>{const d=n.createdAt?.toMillis?n.createdAt.toMillis():0;return(o.createdAt?.toMillis?o.createdAt.toMillis():0)-d});const s=document.getElementById("doubts-history");if(l.length===0){s.innerHTML='<div class="empty-state"><div class="empty-state-icon">💬</div><div class="empty-state-title">No doubts submitted yet</div></div>';return}s.innerHTML=l.map(n=>`
      <div class="card mb-4" style="cursor:pointer;" data-id="${n.id}">
        <div style="display:flex;justify-content:space-between;align-items:start;">
          <div style="flex:1;">
            <p style="font-size:var(--fs-sm);color:var(--neutral-200);">${n.text||""}</p>
            ${n.imageUrl?'<span style="font-size:var(--fs-xs);color:var(--cyan-400);">📎 Attachment</span>':""}
          </div>
          <div style="text-align:right;margin-left:1rem;">
            <span class="badge ${n.status==="open"?"badge-warning":"badge-success"}">${n.status}</span>
            <div style="font-size:var(--fs-xs);color:var(--neutral-500);margin-top:4px;">${le(n.createdAt)}</div>
          </div>
        </div>
      </div>
    `).join(""),s.querySelectorAll(".card[data-id]").forEach(n=>{n.addEventListener("click",()=>r(n.dataset.id))})}catch(i){console.error("Load doubt history error:",i);const s=document.getElementById("doubts-history");s.innerHTML='<div class="empty-state"><div class="empty-state-icon">❌</div><div class="empty-state-title">Failed to load doubts</div></div>'}}async function r(i){const s=l.find(u=>u.id===i);if(!s)return;const o=(await g.collection("batches").doc(t).collection("doubts").doc(i).collection("replies").orderBy("createdAt","asc").get()).docs.map(u=>u.data()),d=document.getElementById("doubt-thread-modal");d.innerHTML=`
      <div class="modal-overlay" id="thread-overlay">
        <div class="modal modal-lg">
          <div class="modal-header">
            <h3>💬 Doubt Thread</h3>
            <button class="modal-close" id="close-thread">✕</button>
          </div>
          <div class="modal-body" style="max-height:60vh;overflow-y:auto;">
            <div class="qa-thread">
              <div class="qa-message student">
                <p>${s.text}</p>
                ${s.imageUrl?`<img src="${s.imageUrl}">`:""}
                <div class="qa-message-meta">You · ${X(s.createdAt)}</div>
              </div>
              ${o.map(u=>`
                <div class="qa-message ${u.authorRole==="student"?"student":"teacher"}">
                  <p>${u.text||""}</p>
                  ${u.imageUrl?`<img src="${u.imageUrl}">`:""}
                  <div class="qa-message-meta">${u.authorRole==="student"?"You":"👨‍🏫 Instructor"} · ${X(u.createdAt)}</div>
                </div>
              `).join("")}
              ${o.length===0&&s.status==="open"?'<p style="text-align:center;color:var(--neutral-500);font-size:var(--fs-sm);padding:1rem;">Awaiting instructor reply...</p>':""}
            </div>
          </div>
          <div class="modal-footer">
            <span class="badge ${s.status==="open"?"badge-warning":"badge-success"}" style="margin-right:auto;">${s.status}</span>
            <button class="btn btn-secondary" id="close-thread-2">Close</button>
          </div>
        </div>
      </div>`,document.getElementById("close-thread").onclick=()=>d.innerHTML="",document.getElementById("close-thread-2").onclick=()=>d.innerHTML="",document.getElementById("thread-overlay").onclick=u=>{u.target===u.currentTarget&&(d.innerHTML="")}}await c()}function qt(a){const e=`
    <div class="card">
      <div class="card-header" style="display:flex;justify-content:space-between;align-items:center;">
        <h3>Course Materials</h3>
      </div>
      <div class="card-body">
        <div id="materials-container" style="display:flex;flex-direction:column;gap:1.5rem;">
          <div class="text-center" style="padding:2rem;"><span class="spinner"></span> Loading materials...</div>
        </div>
      </div>
    </div>
  `;a.innerHTML=M("Course Materials",e),T(),jt()}async function jt(){const a=document.getElementById("materials-container"),e=f.get("selectedBatch");if(!e){a.innerHTML='<div class="empty-state">No batch selected.</div>';return}try{const t=await g.collection("batches").doc(e).collection("materials").orderBy("createdAt","desc").get();if(t.empty){a.innerHTML=`
        <div class="empty-state" style="text-align:center;padding:3rem 1rem;background:var(--glass-bg);border:1px dashed var(--glass-border);border-radius:var(--radius-lg);">
          <div style="font-size:3rem;margin-bottom:1rem;opacity:0.5;">📁</div>
          <h3 style="color:var(--neutral-300);">No materials yet</h3>
          <p style="color:var(--neutral-500);font-size:var(--fs-sm);">Check back later for course materials and notes.</p>
        </div>
      `;return}const l={};t.forEach(r=>{const i=r.data(),s=i.month||"Other";l[s]||(l[s]=[]),l[s].push(i.name)});let c="";for(const[r,i]of Object.entries(l))c+=`
        <div class="material-group" style="background:var(--glass-bg);border:1px solid var(--glass-border);border-radius:var(--radius-md);padding:1.5rem;">
          <h4 style="color:var(--primary-400);margin-bottom:1rem;font-size:var(--fs-md);border-bottom:1px solid var(--glass-border);padding-bottom:0.5rem;">${r}</h4>
          <ul style="list-style-type:disc;padding-left:1.5rem;display:flex;flex-direction:column;gap:0.5rem;">
            ${i.map(s=>`
              <li style="color:var(--neutral-200);font-size:var(--fs-sm);">${s}</li>
            `).join("")}
          </ul>
        </div>
      `;a.innerHTML=c}catch(t){a.innerHTML=`<div class="empty-state" style="color:var(--error-400);">Failed to load materials: ${t.message}</div>`}}async function Ut(a){a.innerHTML=M("Contact",`
    <div class="page-header"><h1>📞 Contact Information</h1></div>
    <div class="card" style="max-width:600px;" id="contact-content">
      <div class="skeleton skeleton-text"></div>
      <div class="skeleton skeleton-text" style="width:60%;"></div>
    </div>
  `),T();try{const e=await g.collection("settings").doc("contact").get(),t=document.getElementById("contact-content");if(e.exists){const l=e.data();t.innerHTML=`
        ${l.whatsapp1?`
          <div style="display:flex;align-items:center;gap:1rem;padding:1rem;background:rgba(37,211,102,0.1);border:1px solid rgba(37,211,102,0.2);border-radius:var(--radius-md);margin-bottom:1rem;">
            <span style="font-size:2rem;">💬</span>
            <div>
              <div style="font-size:var(--fs-xs);color:var(--neutral-400);">WhatsApp</div>
              <a href="https://wa.me/${l.whatsapp1.replace(/[^0-9]/g,"")}" target="_blank" style="font-size:var(--fs-lg);font-weight:600;color:#25D366;">${l.whatsapp1}</a>
            </div>
          </div>
        `:""}
        ${l.whatsapp2?`
          <div style="display:flex;align-items:center;gap:1rem;padding:1rem;background:rgba(37,211,102,0.1);border:1px solid rgba(37,211,102,0.2);border-radius:var(--radius-md);margin-bottom:1rem;">
            <span style="font-size:2rem;">💬</span>
            <div>
              <div style="font-size:var(--fs-xs);color:var(--neutral-400);">WhatsApp 2</div>
              <a href="https://wa.me/${l.whatsapp2.replace(/[^0-9]/g,"")}" target="_blank" style="font-size:var(--fs-lg);font-weight:600;color:#25D366;">${l.whatsapp2}</a>
            </div>
          </div>
        `:""}
        ${l.hotline?`
          <div style="display:flex;align-items:center;gap:1rem;padding:1rem;background:rgba(108,99,255,0.1);border:1px solid rgba(108,99,255,0.2);border-radius:var(--radius-md);margin-bottom:1rem;">
            <span style="font-size:2rem;">📞</span>
            <div>
              <div style="font-size:var(--fs-xs);color:var(--neutral-400);">Hotline</div>
              <a href="tel:${l.hotline}" style="font-size:var(--fs-lg);font-weight:600;color:var(--accent-400);">${l.hotline}</a>
            </div>
          </div>
        `:""}
        ${l.additionalInfo?`
          <div style="padding:1rem;background:var(--glass-bg);border:1px solid var(--glass-border);border-radius:var(--radius-md);">
            <div style="font-size:var(--fs-xs);color:var(--neutral-400);margin-bottom:0.5rem;">Additional Info</div>
            <p style="font-size:var(--fs-sm);color:var(--neutral-200);white-space:pre-wrap;">${l.additionalInfo}</p>
          </div>
        `:""}
        ${!l.whatsapp1&&!l.hotline?'<p class="text-muted">No contact information set yet.</p>':""}
      `}else t.innerHTML='<p class="text-muted">No contact information available.</p>'}catch(e){console.error(e)}}const ye=document.getElementById("app");function L(a,e){ye.innerHTML="",a(ye,e)}E.addRoute("/login",a=>L(qe,a));E.addRoute("/register",a=>L(je,a));E.addRoute("/verify-email",a=>L(Ue,a));E.addRoute("/batch-select",a=>L(Fe,a));E.addRoute("/pending",a=>L(_e,a));E.addRoute("/banned",a=>L(Ve,a));E.addRoute("/admin/dashboard",a=>L(Ge,a));E.addRoute("/admin/students",a=>L(Ke,a));E.addRoute("/admin/instructors",a=>L(Ze,a));E.addRoute("/admin/tests",a=>L(tt,a));E.addRoute("/admin/exam-import",a=>L(at,a));E.addRoute("/admin/exam-analysis",a=>L(ot,a));E.addRoute("/admin/exam-types",a=>L(dt,a));E.addRoute("/admin/rankings",a=>L(mt,a));E.addRoute("/admin/homework",a=>L(ut,a));E.addRoute("/admin/videos",a=>L(pt,a));E.addRoute("/admin/articles",a=>L(vt,a));E.addRoute("/admin/qa",a=>L(gt,a));E.addRoute("/admin/flyers",a=>L(yt,a));E.addRoute("/admin/contact",a=>L(bt,a));E.addRoute("/admin/settings",a=>L(xt,a));E.addRoute("/admin/materials",a=>L($e,a));E.addRoute("/teacher/dashboard",a=>L(Et,a));E.addRoute("/teacher/students",a=>L(kt,a));E.addRoute("/teacher/doubts",a=>L($t,a));E.addRoute("/teacher/homework",a=>L(It,a));E.addRoute("/teacher/materials",a=>L($e,a));E.addRoute("/student/dashboard",a=>L(Bt,a));E.addRoute("/student/profile",a=>L(Ie,a));E.addRoute("/student/marks",a=>L(Tt,a));E.addRoute("/student/leaderboard",a=>L(At,a));E.addRoute("/student/homework",a=>L(Ht,a));E.addRoute("/student/videos",a=>L(Nt,a));E.addRoute("/student/articles",a=>L(Rt,a));E.addRoute("/student/doubts",a=>L(Dt,a));E.addRoute("/student/materials",a=>L(qt,a));E.addRoute("/student/contact",a=>L(Ut,a));E.beforeEach=a=>{const e=f.get("role"),t=f.get("user"),l=f.get("selectedBatch");if(["/login","/register","/verify-email","/banned"].includes(a)){if(t&&e&&e!=="pending"&&e!=="unverified"&&e!=="banned"&&(l||e==="student")){const c=e==="admin"?"/admin/dashboard":e==="sub-teacher"||e==="instructor"?"/teacher/dashboard":"/student/dashboard";return E.navigate(c),!1}return!0}return t?e==="banned"?a!=="/banned"?(E.navigate("/banned"),!1):!0:e==="pending"?a!=="/pending"?(E.navigate("/pending"),!1):!0:e==="unverified"?a!=="/verify-email"?(E.navigate("/verify-email"),!1):!0:(e==="admin"||e==="sub-teacher"||e==="instructor")&&!l&&a!=="/batch-select"?(E.navigate("/batch-select"),!1):a.startsWith("/admin")?e==="admin"||(e==="instructor"||e==="sub-teacher")&&a==="/admin/tests"&&f.get("userProfile")?.canEditMarks?!0:(E.navigate(e==="sub-teacher"||e==="instructor"?"/teacher/dashboard":"/student/dashboard"),!1):a.startsWith("/teacher")&&e!=="sub-teacher"&&e!=="instructor"&&e!=="admin"?(E.navigate("/student/dashboard"),!1):!0:(E.navigate("/login"),!1)};async function Ft(){const a=new URLSearchParams(window.location.search),e=a.get("mode"),t=a.get("oobCode");e&&t&&(window.history.replaceState({},document.title,window.location.pathname),e==="verifyEmail"?window.location.hash=`#/verify-email?mode=${e}&oobCode=${t}`:window.location.hash=`#/login?mode=${e}&oobCode=${t}`),await De();const l=document.getElementById("loading-screen");l&&l.classList.add("hidden");const c=f.get("role"),r=f.get("user"),i=window.location.hash.slice(1),s=i.split("?")[0],n=i.split("?")[1]||"";if(s==="/verify-email"&&n.includes("mode=verifyEmail")){E.resolve();return}if(!r)c==="banned"?E.navigate("/banned"):!i||i==="/"?E.navigate("/login"):E.resolve();else if(c==="banned")E.navigate("/banned");else if(c==="pending")E.navigate("/pending");else if(c==="unverified")E.navigate("/verify-email");else if((c==="admin"||c==="sub-teacher"||c==="instructor")&&!f.get("selectedBatch"))E.navigate("/batch-select");else if(!i||i==="/"||i==="/login"){const o=c==="admin"?"/admin/dashboard":c==="sub-teacher"||c==="instructor"?"/teacher/dashboard":"/student/dashboard";E.navigate(o)}else E.resolve()}Ft();
