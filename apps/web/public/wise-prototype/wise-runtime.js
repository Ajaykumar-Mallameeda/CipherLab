(function(){
window.__mountWisePrototype = function(options) {
  const __cleanups = [];
  const __origDocAdd = document.addEventListener.bind(document);
  const __origWinAdd = window.addEventListener.bind(window);
  const __trackDoc = function(type, fn, opts) { __origDocAdd(type, fn, opts); __cleanups.push(() => document.removeEventListener(type, fn, opts)); };
  const __trackWin = function(type, fn, opts) { __origWinAdd(type, fn, opts); __cleanups.push(() => window.removeEventListener(type, fn, opts)); };
  const __docProxy = new Proxy(document, {
    get(target, prop) {
      if (prop === 'addEventListener') return __trackDoc;
      const val = target[prop];
      return typeof val === 'function' ? val.bind(target) : val;
    }
  });
  const __winProxy = new Proxy(window, {
    get(target, prop) {
      if (prop === 'addEventListener') return __trackWin;
      const val = target[prop];
      return typeof val === 'function' ? val.bind(target) : val;
    }
  });
  const __run = function(document, window) {

"use strict";

// Textbook RSA. Inputs are bounded at the UI boundary.
const ToyRSA = (() => {
  function integer(input, label) {
    const value = String(input).trim();
    if (!/^\d{1,9}$/.test(value)) throw new Error(label + " must be a whole number.");
    return BigInt(value);
  }

  function isPrime(value) {
    if (value < 2n) return false;
    for (let factor = 2n; factor * factor <= value; factor++) {
      if (value % factor === 0n) return false;
    }
    return true;
  }

  function euclid(a, b) {
    let x = 1n, y = 0n;
    const trace = [];
    while (b !== 0n) {
      const quotient = a / b;
      trace.push({ a, b, quotient, remainder: a % b, coefficient: x });
      [a, b] = [b, a % b];
      [x, y] = [y, x - quotient * y];
    }
    return { gcd: a, coefficient: x, trace };
  }

  const gcd = (a, b) => euclid(a, b).gcd;
  const totient = (p, q) => (p - 1n) * (q - 1n);
  const bits = value => value.toString(2).length;

  function inverse(e, phi) {
    const work = euclid(e, phi);
    if (work.gcd !== 1n) throw new Error("e must be coprime to φ(n). The current greatest common divisor is " + work.gcd + ".");
    return (work.coefficient % phi + phi) % phi;
  }

  function primes(pInput, qInput) {
    const p = integer(pInput, "Prime p");
    const q = integer(qInput, "Prime q");
    if (p > 251n || !isPrime(p)) throw new Error("Choose a prime p between 2 and 251.");
    if (q > 251n || !isPrime(q)) throw new Error("Choose a prime q between 2 and 251.");
    if (p === q) throw new Error("Choose two distinct primes.");
    if (totient(p, q) <= 2n) throw new Error("This pair leaves no valid public exponent. Choose a larger prime.");
    return { p, q };
  }

  function exponent(input, phi) {
    const e = integer(input, "Public exponent e");
    if (e <= 1n || e >= phi) throw new Error("Choose e so 1 < e < " + phi + ".");
    if (gcd(e, phi) !== 1n) throw new Error("e must be coprime to φ(n). Their greatest common divisor is " + gcd(e, phi) + ".");
    return e;
  }

  function makeKey(pInput, qInput, eInput) {
    const { p, q } = primes(pInput, qInput);
    const phi = totient(p, q);
    const e = exponent(eInput, phi);
    return { p, q, n:p*q, phi, e, d:inverse(e, phi) };
  }

  function power(base, exponent, modulus, trace) {
    let value = 1n, factor = base % modulus;
    while (exponent > 0n) {
      if (exponent % 2n === 1n) value = value * factor % modulus;
      if (trace) trace.push({exponent,factor,value});
      factor = factor * factor % modulus;
      exponent /= 2n;
    }
    return value;
  }

  function encrypt(input, key) {
    const message = integer(input, "Message");
    if (message >= key.n) throw new Error("Choose a message from 0 through " + (key.n - 1n) + ".");
    return { message, cipher:power(message, key.e, key.n) };
  }

  const decrypt = (cipher, key) => power(cipher, key.d, key.n);
  const verify = (message, recovered) => message === recovered;

  function generate(length) {
    if (!Number.isInteger(length) || length < 3 || length > 8) throw Error("Choose a prime bit length from 3 to 8.");
    const pool = [];
    for (let candidate = 2 ** (length - 1); candidate < 2 ** length; candidate++) {
      if (isPrime(BigInt(candidate))) pool.push(candidate);
    }
    if (pool.length < 2) throw new Error("That bit length cannot supply two distinct primes.");
    const p = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    const q = pool[Math.floor(Math.random() * pool.length)];
    return { p, q };
  }

  return { integer,isPrime,euclid,gcd,totient,bits,inverse,primes,exponent,makeKey,power,encrypt,decrypt,verify,generate };
})();

// Curriculum, scene content and questions are independently editable.
const domains = [
  ["Cryptography",["Traditional cryptography","Post-quantum cryptography"]],
  ["Penetration testing",["Software penetration testing","Hardware penetration testing","Network penetration testing"]],
  ["Adversarial machine learning",["Black-box","White-box","Gray-box"]]
];
const questions = [
  { prompt:"Which key should Alice use to encrypt a message for Bob?", options:["Bob’s public key","Bob’s private key","The CA’s public key"], answer:0,glyphs:["key","lock","cert"],
    hint:"Choose the recipient’s shareable key. Only Bob should be able to reverse the operation.",
    good:"Bob’s public key encrypts the message. Bob uses his private key to decrypt it.",
    wrong:["","Bob keeps that key inside his own boundary and uses it to decrypt.","The CA’s public key checks the issuer’s signature. Encrypt for the intended recipient."] },
  { prompt:"Which value stays inside Bob’s boundary?", options:["Ciphertext c","Public exponent e","Private exponent d"], answer:2,glyphs:["msg","key","lock"],
    hint:"Look for the exponent Bob uses when recovering the message.",
    good:"The private exponent d is part of Bob’s private key.",
    wrong:["Ciphertext travels across the channel so Bob can receive it.","The public exponent e is part of the key Bob shares."] },
  { prompt:"Which key verifies the signature on Bob’s certificate?", options:["Bob’s public key","The CA’s public key","Bob’s private key"], answer:1,glyphs:["key","cert","lock"],
    hint:"Start with the identity of the party that issued and signed the certificate.",
    good:"The issuer signs with its private key. Alice checks that signature with the issuer’s public key.",
    wrong:["Bob’s key is the subject of the certificate. The issuer’s public key verifies the signature.","","Bob’s private key is used inside his own boundary. The certificate was signed by the issuer."] }
];
const trustCases = {
  trusted:{label:"Trusted certificate",issuer:"Campus CA",identity:"bob.lab",expiry:"2032-06-30",issuerOK:true,reason:"The issuer is trusted, the certificate is current, and its identity matches bob.lab."},
  expired:{label:"Expired certificate",issuer:"Campus CA",identity:"bob.lab",expiry:"2029-06-30",issuerOK:true,reason:"The certificate expired before the lab clock date. A trusted issuer and matching name cannot revive an expired certificate."},
  untrusted:{label:"Untrusted issuer",issuer:"Example CA",identity:"bob.lab",expiry:"2032-06-30",issuerOK:false,reason:"Example CA is absent from Alice’s trust store. Alice has no configured trust anchor for this issuer."},
  mismatch:{label:"Identity mismatch",issuer:"Campus CA",identity:"eve.lab",expiry:"2032-06-30",issuerOK:true,reason:"The certificate names eve.lab, while Alice expects bob.lab."}
};
const clockDate = "2030-06-30";
const validateTrust = cert => ({
  issuer:cert.issuerOK, date:clockDate <= cert.expiry, name:cert.identity === "bob.lab"
});
const scene = (id,phase,title,objective,body,visual,extra={}) => ({id,phase,title,objective,body,visual,...extra});
const scenes = [
  scene("start","Orientation","Two keys, two roles","Follow one message from Alice to Bob.",
    "Bob makes a pair of related keys. Alice can use the public half to encrypt a message. Bob alone holds the private half needed to recover it. Click an actor in the diagram to inspect their role.","channel"),
  scene("actors","Orientation","Meet Alice and Bob","Identify who owns the keys.",
    "Alice is the sender and Bob is the recipient. Bob publishes his public key and keeps his private key in his own boundary. The channel carries only what the two parties choose to send.","channel"),
  scene("primes","Key generation","Choose two primes","Set the inputs for Bob’s key pair.",
    "A prime has exactly two positive divisors. RSA starts with two distinct primes. Choose them manually, or generate two primes of a specified bit length.","math",
    {fields:["p","q","bits"],action:"Use these primes",formula:"p, q ∈ primes · p ≠ q",active:["p","q"],hint:"Try p = 5 and q = 11. Prime bit length describes each input."}),
  scene("modulus","Key generation","Calculate the modulus","Multiply the two primes to obtain n.",
    "The modulus is shared by both keys. Modular arithmetic folds results back into the range from 0 through n − 1.","math",
    {action:"Calculate n",formula:"n = p × q",active:["p","q","n"]}),
  scene("totient","Key generation","Calculate Euler’s totient","Count the residues coprime to n.",
    "With distinct primes, φ(n) is (p − 1)(q − 1). Euler’s totient gives the modulus we use when pairing the two exponents.","math",
    {action:"Calculate φ(n)",formula:"φ(n) = (p − 1)(q − 1)",active:["p","q","phi"]}),
  scene("exponent","Key generation","Choose a public exponent","Find an exponent coprime to φ(n).",
    "Two numbers are coprime when their greatest common divisor is 1. This condition lets us find a modular inverse for e.","math",
    {fields:["e"],action:"Check exponent",formula:"1 < e < φ(n)\ngcd(e, φ(n)) = 1",active:["phi","e"],hint:"Try e = 3 for the default primes."}),
  scene("inverse","Key generation","Derive the private exponent","Use the extended Euclidean algorithm to find d.",
    "The modular inverse makes e × d leave remainder 1 when divided by φ(n). The extended Euclidean algorithm finds the coefficient that gives this inverse.","math",
    {action:"Calculate d",formula:"d = e⁻¹ mod φ(n)",active:["e","phi","d"]}),
  scene("keys","Key generation","Assemble the key pair","Pair each exponent with the shared modulus.",
    "The public key contains (e, n). The private key contains (d, n). This lab shows both for teaching. Bob keeps d within his boundary during communication.","math",
    {action:"Generate key pair",formula:"Public key  = (e, n)\nPrivate key = (d, n)",active:["n","e","d","public","private"]}),
  scene("share","Message exchange","Share Bob’s public key","Move the public key from Bob to Alice.",
    "A shareable public key lets anyone encrypt for Bob. A later step will add a certificate so Alice can check that the key belongs to the intended recipient.","channel",
    {action:"Share public key",active:["public","alice","bob"]}),
  scene("encrypt","Message exchange","Encrypt a message","Transform a number into ciphertext.",
    "Alice raises the message to Bob’s public exponent, then takes the remainder modulo n. Changing the message changes the encryption input.","channel",
    {fields:["message"],action:"Encrypt message",formula:"c = mᵉ mod n",active:["alice","public","message"]}),
  scene("send","Message exchange","Send the ciphertext","Watch the encrypted value cross the channel.",
    "Alice sends c to Bob. Both actors see the ciphertext on the channel. Only Bob has the private key used in the next operation.","channel",
    {action:"Send ciphertext",active:["cipher","bob"]}),
  scene("decrypt","Message exchange","Decrypt and verify","Recover the original number and check equality.",
    "Bob uses his private exponent inside his boundary. Reducing the result modulo n recovers the numeric message.","channel",
    {action:"Decrypt and verify",formula:"m′ = cᵈ mod n",active:["bob","private","recovered"]}),
  scene("authority","Certificate trust","Request a certificate","Bind Bob’s public key to his identity.",
    "Bob sends his identity and public key to the certificate authority (CA). After checking identity, the CA signs the certificate with its own private key. In this simulation, the request and issuance are illustrated.","trust",
    {action:"Request certificate",active:["bob","ca","cert"]}),
  scene("trust","Certificate trust","Verify certificate trust","Check the issuer, validity and expected identity.",
    "Alice uses the CA’s public key to verify its signature. That is separate from encrypting a message with Bob’s public key. This trust simulation illustrates three policy checks and assumes an intact signature.","trust",
    {fields:["case"],action:"Verify certificate",active:["alice","ca","cert"],hint:"Change the scenario to test a different trust decision."}),
  scene("assessment","Knowledge check","Test your understanding","Apply the key and certificate roles you just practiced.",
    "Choose a role or value from each prompt. You can use a hint and retry each question before moving on.","quiz"),
  scene("summary","Experiment summary","Review your results","Compare your inputs and outputs to explain what happened.",
    "The summary records your latest completed computation and trust case. Restart to repeat the experiment with different parameters.","summary")
];

const $ = id => document.getElementById(id);
const icon = (name, cls="icon") => '<svg class="'+cls+'" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><use href="#i-'+name+'"/></svg>';
const pair = (a,n) => "(" + a + ", " + n + ")";
const ellipsis = "—";
const value = x => x ?? ellipsis;
const initial = () => ({screen:"entry",index:0,furthest:0,done:new Set(),draft:{p:"5",q:"11",e:"3",message:"7",case:"trusted",bits:"4"},
  data:{},q:0,pick:null,hint:false,answers:new Set(),inspected:null,motion:null,paused:false});
let state = initial();

const inspectDescriptions = {
  alice:["Alice · sender","Alice receives Bob’s shareable public key, checks its identity when a certificate is provided, and encrypts for Bob."],
  bob:["Bob · recipient","Bob generates the pair and decrypts locally with his private exponent."],
  p:["Prime p","The first prime input. Its bit length counts digits in its binary representation."],
  q:["Prime q","The second prime input. It must differ from p."],
  n:["Modulus n","Both keys use n. A message in this lab must be between 0 and n − 1."],
  phi:["Euler’s totient φ(n)","The number of residues coprime to n. Here it is (p − 1)(q − 1)."],
  e:["Public exponent e","Alice uses this exponent for encryption. It must be coprime to φ(n)."],
  d:["Private exponent d","Bob uses this exponent for decryption. It is the inverse of e modulo φ(n)."],
  public:["Public key (e, n)","This shareable key lets Alice encrypt to Bob."],
  private:["Private key (d, n)","Bob retains this key. Only the public key is carried across the channel."],
  message:["Plaintext m","The integer Alice selects as her original message."],
  cipher:["Ciphertext c","The remainder mᵉ mod n. This value travels from Alice to Bob."],
  recovered:["Recovered m′","Bob computes cᵈ mod n and compares that value with Alice’s original."],
  ca:["Certificate authority","The CA signs using its private key. Alice uses its public key to verify the signature."],
  cert:["Public-key certificate","A signed statement that binds an identity to a public key. Alice also checks its issuer, dates and name."]
};


// SVG instruments use labelled nodes and fixed coordinates within each operation family.
const svgIcon = (name,x,y,color="#fff") => '<use href="#i-'+name+'" x="'+x+'" y="'+y+'" width="20" height="20" fill="none" stroke="'+color+'" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"/>';
const svgText = (x,y,label,style="",size=15,anchor="start") => '<text x="'+x+'" y="'+y+'" class="'+style+'" font-size="'+size+'" text-anchor="'+anchor+'">'+label+'</text>';
const wire = (path,on=false,failed=false,arrow=true) => '<path d="'+path+'" class="track'+(on?' active':'')+(failed?' failed':'')+'" '+(arrow?'marker-end="url(#'+(failed?'arrow-fail':on?'arrow-active':'arrow')+')"':'')+'/>';
function tile(id,x,y,w,title,detail,glyph,on,live,tint="#fff") {
  const h = 58;
  const selection = live && state.inspected === id ? " selected" : "";
  const access = live ? ' data-entity="'+id+'" role="button" tabindex="0" aria-label="Inspect '+title+'"' : "";
  return '<g transform="translate('+x+' '+y+')"'+access+'><rect class="nodeplate'+(on?' active':'')+selection+'" width="'+w+'" height="'+h+'" rx="8"/>'+
    svgIcon(glyph,12,18,tint)+svgText(41,23,title,"",14)+svgText(41,43,value(detail),"value detail-line",Math.min(13,(w-47)/(String(value(detail)).length*.65)))+'</g>';
}

function channel(data,active,live) {
  const on = id => active.includes(id);
  const {key,message,cipher,recovered,shared,sent} = data;
  const boundary = (x,title,sub) => '<rect x="'+x+'" y="42" width="223" height="264" rx="13" fill="#21271f" stroke="#4a5846"/>'+
    svgText(x+16,270,title,"",16)+svgText(x+16,288,sub,"dim",12);
  return boundary(22,"Sender boundary","Alice’s workspace")+boundary(515,"Recipient boundary","Bob’s workspace")+
    tile("alice",38,59,191,"Alice","Sender","person",on("alice"),live)+
    tile("bob",531,59,191,"Bob","Recipient","person",on("bob"),live)+
    wire("M245 151H515",on("cipher")||on("message"))+
    wire("M515 207H245",on("public"))+
    svgText(380,134,"Message channel","dim",14,"middle")+
    svgText(380,176,sent ? "c = "+cipher : "Ciphertext →","value",14,"middle")+
    svgText(380,231,shared&&key ? pair(key.e,key.n) : "← Public key","value dim",14,"middle")+
    tile("message",38,122,191,"Plaintext",message===undefined?"Message m":"m = "+message,"msg",on("message"),live)+
    tile("public",38,187,191,"Public key",shared&&key?pair(key.e,key.n):"Bob’s shareable key","key",on("public"),live,"#c5edab")+
    tile(recovered===undefined?"cipher":"recovered",531,122,191,recovered===undefined?"Ciphertext":"Recovered message",recovered!==undefined?"m′ = "+recovered:sent?"c = "+cipher:"Awaiting delivery","msg",on("cipher")||on("recovered"),live,"#b9e8c4")+
    tile("private",531,187,191,"Private key",key?pair(key.d,key.n):"Stays with Bob","lock",on("private"),live,"#efe9d6");
}

function mathDiagram(data,active,live) {
  const on = id => active.includes(id);
  const items = [
    ["p",24,45,"Prime p",data.p,"calc"],["q",24,142,"Prime q",data.q,"calc"],
    ["n",213,45,"Modulus n",data.n,"calc"],["phi",213,142,"Totient φ(n)",data.phi,"calc"],
    ["e",402,45,"Public e",data.e,"key"],["d",402,142,"Private d",data.d,"lock"],
    ["public",591,45,"Public key",data.key?pair(data.e,data.n):null,"key","#c5edab"],
    ["private",591,142,"Private key",data.key?pair(data.d,data.n):null,"lock","#efe9d6"]
  ];
  const link = (path,id,dependency) => wire(path,on(id)&&on(dependency));
  return link("M166 74H213","n","p")+link("M166 171H213","phi","q")+
    link("M166 74H188V159H213","phi","p")+link("M166 171H181V86H213","n","q")+
    link("M355 171H377V74H402","e","phi")+link("M355 171H402","d","phi")+
    link("M473 103V142","d","e")+link("M544 74H591","public","e")+link("M544 171H591","private","d")+
    link("M284 45V25H662V45","public","n")+link("M284 103V228H662V200","private","n")+
    items.map(([id,x,y,title,detail,glyph,tint])=>tile(id,x,y,142,title,detail,glyph,on(id),live,tint)).join("")+
    svgText(24,267,"Inputs","dim",14)+svgText(213,267,"Shared mathematics","dim",14)+
    svgText(402,267,"Exponents","dim",14)+svgText(591,267,"Bob’s output keys","dim",14);
}
function trustDiagram(data,active,live) {
  const cert = trustCases[state.index===12?"trusted":state.draft.case];
  const status = data.trust;
  const rejected = status && !Object.values(status).every(Boolean);
  return wire("M608 169C592 102 525 66 470 66",active.includes("bob"))+
    wire("M295 66C219 66 154 103 146 169",active.includes("alice"),status?.issuer===false)+
    wire("M380 95V169",active.includes("cert"),status?.date===false)+
    wire("M294 198H240",active.includes("alice"),status?.name===false)+
    svgText(551,119,"Identity + key","dim",13,"middle")+svgText(203,119,"Issuer public key","dim",13,"middle")+
    tile("ca",295,37,175,"Authority (CA)",data.certificate?cert.issuer:"Issuer","cert",true,live)+
    tile("alice",40,169,200,"Alice","Trusts Campus CA","person",active.includes("alice"),live)+
    tile("cert",294,169,172,"Certificate",data.certificate?cert.identity:"Awaiting issuance","cert",active.includes("cert"),live)+
    tile("bob",520,169,200,"Bob",data.key?pair(data.key.e,data.key.n):"Certificate subject","person",active.includes("bob"),live)+
    svgText(380,267,status?(rejected?"Certificate rejected":"Certificate trusted"):data.certificate?"Identity bound to a public key":"Certificate request",""+(status?(rejected?"trust-bad":"trust-good"):"dim"),17,"middle");
}

function diagram(kind,data,active=[],live=false) {
  const drawings = {channel,math:mathDiagram,trust:trustDiagram};
  const accessible = live ? 'role="group" aria-labelledby="diagram-title"' : 'role="img" aria-labelledby="diagram-title-'+kind+'"';
  const labels = {channel:"Alice and Bob with a channel for ciphertext and a separate return path for Bob’s public key.",math:"From two prime inputs to the modulus, totient, two exponents and Bob’s key pair.",trust:"Bob requests a signed certificate. Alice checks the binding using the certificate and the issuer’s public key."};
  const id = live?"diagram-title":"diagram-title-"+kind;
  const prefix = (live?"live-":"preview-")+kind+"-";
  return '<svg class="diagram" viewBox="0 0 760 340" '+accessible+' xmlns="http://www.w3.org/2000/svg"><title id="'+id+'">'+labels[kind]+'</title>'+
    '<defs><pattern id="'+prefix+'grid'+'" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#2f3a2c" stroke-width=".65"/></pattern>'+
    [["arrow","#a2ab9e"],["arrow-active","#c5edab"],["arrow-fail","#ffa7a9"]].map(([key,color])=>'<marker id="'+prefix+key+'" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="m1 1 5 3-5 3" fill="none" stroke="'+color+'"/></marker>').join("")+
    '</defs><rect width="760" height="340" fill="url(#'+prefix+'grid'+')"/>'+
    (kind==="math"?'<g transform="translate(0 22)">'+drawings[kind](data,active,live)+'</g>':drawings[kind](data,active,live)).replaceAll('url(#arrow','url(#'+prefix+'arrow')+
    '<g class="motion-layer" aria-hidden="true"></g></svg>';
}

// One current execution owns its motion. Navigation, edits, and reset cancel it.
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
function stopMotion() {
  state.animations?.forEach(animation=>animation.cancel());
  state.animations = [];
  state.motion = null;
  $("diagram").querySelector(".motion-layer")?.replaceChildren();
}
function motionButtons() {
  const s = scenes[state.index];
  $("replay").disabled = !state.done.has(s.id) || reduceMotion.matches || !routes[s.id];
  $("pause").disabled = !state.motion || state.motion.playState === "finished";
  $("pause").innerHTML = icon(state.paused ? "play" : "pause") + (state.paused ? "Resume" : "Pause");
}

const routes = {
  primes:[[[96,90],[96,173]],d=>"p="+d.p+" · q="+d.q],
  modulus:[[[96,96],[167,96],[188,96],[282,96]],d=>"p = "+d.p],
  totient:[[[167,192],[188,192],[285,192]],d=>"φ = "+d.phi],
  exponent:[[[300,192],[377,192],[377,97],[474,97]],d=>"e = "+d.e],
  inverse:[[[473,98],[473,192]],d=>"d = "+d.d],
  keys:[[[475,98],[665,98]],d=>pair(d.e,d.n)],
  share:[[[554,207],[380,207],[212,207]],d=>pair(d.key.e,d.key.n)],
  encrypt:[[[114,151],[202,151]],d=>"c = "+d.cipher],
  send:[[[224,151],[380,151],[540,151]],d=>"c = "+d.cipher],
  decrypt:[[[626,204],[626,151]],d=>"m′ = "+d.recovered],
  authority:[[[605,182],[538,95],[380,67],[380,107],[380,198]],()=> "Request → certificate"],
  trust:[[[380,198],[290,198],[147,198]],d=>Object.values(d.trust).every(Boolean)?"Trusted":"Rejected"]
};
const additionalRoutes = {
  modulus:[[[96,192],[174,192],[174,112],[282,96]],d=>"q = "+d.q],
  keys:[[[475,193],[665,193]],d=>pair(d.d,d.n)]
};
function playMotion() {
  stopMotion();
  if (reduceMotion.matches) return motionButtons();
  const s = scenes[state.index];
  const route = routes[s.id];
  if (!route || !state.done.has(s.id)) return motionButtons();
  const layer = $("diagram").querySelector(".motion-layer");
  const journeys = [route,...(additionalRoutes[s.id]?[additionalRoutes[s.id]]:[])];
  state.animations = journeys.map(([points,label],index)=>{
    const caption = label(state.data);
    const width = Math.max(70,caption.length*8+18);
    layer.insertAdjacentHTML("beforeend",'<g class="packet"><rect x="'+(-width/2)+'" y="-13" width="'+width+'" height="26" rx="6" fill="'+(index&&s.id==="keys"?"#efe9d6":"#c5edab")+'"/><text y="5" text-anchor="middle" class="value" style="fill:#171717" font-size="13">'+caption+'</text></g>');
    const frames = points.map(([x,y],i)=>({transform:"translate("+x+"px,"+y+"px)",opacity:i===0?.12:1}));
    frames.push({...frames.at(-1),opacity:0});
    const animation = layer.lastElementChild.animate(frames,{duration:1050,easing:"cubic-bezier(.24,.68,.3,1)"});
    if (state.paused) animation.pause();
    return animation;
  });
  state.motion = state.animations[0];
  state.motion.onfinish = event => {
    if (state.motion !== event.target) return;
    stopMotion();
    motionButtons();
  };
  motionButtons();
}
reduceMotion.addEventListener("change",()=>{stopMotion();motionButtons();});


// Operations commit one step at a time. Editing inputs drops their dependent results.
const operations = {
  primes() {
    const primes = ToyRSA.primes(state.draft.p,state.draft.q);
    Object.assign(state.data,primes);
    const phi = ToyRSA.totient(primes.p,primes.q);
    // Exponent validation is a separate operation.
  },
  modulus(d) { d.n = d.p * d.q; },
  totient(d) { d.phi = ToyRSA.totient(d.p,d.q); },
  exponent(d) { d.e = ToyRSA.exponent(state.draft.e,d.phi); },
  inverse(d) { d.d = ToyRSA.inverse(d.e,d.phi); },
  keys(d) { d.key = ToyRSA.makeKey(d.p,d.q,d.e); },
  share(d) { d.shared = true; },
  encrypt(d) { Object.assign(d,ToyRSA.encrypt(state.draft.message,d.key)); },
  send(d) { d.sent = true; },
  decrypt(d) { d.recovered = ToyRSA.decrypt(d.cipher,d.key); d.verified = ToyRSA.verify(d.message,d.recovered); },
  authority(d) { d.certificate = true; },
  trust(d) { d.trust = validateTrust(trustCases[state.draft.case]); }
};
const dependencies = {
  p:[2,["p","q","n","phi","e","d","key","shared","message","cipher","sent","recovered","verified","certificate","trust"]],
  q:[2,["p","q","n","phi","e","d","key","shared","message","cipher","sent","recovered","verified","certificate","trust"]],
  e:[5,["e","d","key","shared","message","cipher","sent","recovered","verified","certificate","trust"]],
  message:[9,["message","cipher","sent","recovered","verified"]],
  case:[13,["trust"]]
};
function invalidate(field) {
  const [index,keys] = dependencies[field];
  state.furthest = Math.min(index,state.furthest);
  scenes.slice(index).forEach(s=>state.done.delete(s.id));
  keys.forEach(key=>delete state.data[key]);
  if (field==="message") {
    delete state.data.certificate;
    delete state.data.trust;
  }
  state.answers.clear();
  state.q = 0;
  state.pick = null;
  state.hint = false;
  stopMotion();
}
function refreshExperiment() {
  renderVisual();
  renderTheory();
  renderGuide();
  motionButtons();
}
function runOperation(event) {
  event.preventDefault();
  const s = scenes[state.index];
  const form = $("operation-form");
  clearError();
  try {
    const missing = scenes.slice(2,state.index).find(scene => scene.action && !state.done.has(scene.id));
    if (missing) throw Error("Complete the prerequisite lesson: " + missing.title);
    operations[s.id](state.data);
  } catch (error) {
    showError(error.message);
    const fields = [...form.querySelectorAll("input")];
    fields.forEach(input=>input.setAttribute("aria-invalid","true"));
    fields[0]?.focus();
    return;
  }
  state.done.add(s.id);
  renderTheory();
  renderVisual();
  renderGuide();
  $("operation-hint").textContent = "Step complete. Continue when you’re ready.";
  playMotion();
}
function clearError() {
  $("error").hidden = true;
  $("error").textContent = "";
  $("operation-form").querySelectorAll("[aria-invalid]").forEach(input=>input.removeAttribute("aria-invalid"));
}
function showError(message) {
  $("error").textContent = message;
  $("error").hidden = false;
}
function editable(label,field) {
  return '<label class="field">'+label+'<input name="'+field+'" id="input-'+field+'" type="text" inputmode="numeric" maxlength="9" autocomplete="off" spellcheck="false" aria-describedby="operation-hint error"></label>';
}
const inputs = {
  p:()=>editable("Prime p","p"),
  q:()=>editable("Prime q","q"),
  e:()=>editable("Public exponent e","e"),
  message:()=>editable("Message m","message"),
  bits:()=>'<label class="field">Prime bit length<select name="bits" id="input-bits">'+[3,4,5,6,7,8].map(n=>'<option value="'+n+'">'+n+' bits</option>').join("")+'</select></label><button type="button" data-action="prime-pair">New primes</button>',
  case:()=>'<label class="field">Certificate scenario<select name="case" id="input-case">'+Object.entries(trustCases).map(([id,c])=>'<option value="'+id+'">'+c.label+'</option>').join("")+'</select></label>'
};
function renderOperation() {
  const s = scenes[state.index];
  $("operation").hidden = !s.action;
  $("operation-form").innerHTML = (s.fields??[]).map(field=>inputs[field]()).join("")+
    (s.action?'<button class="primary" id="perform" type="submit">'+s.action+icon("arrow")+'</button>':"");
  $("operation-hint").textContent = s.hint ?? "Run this operation to continue.";
  if (s.id==="encrypt") $("operation-hint").textContent = state.data.n ? "Choose an integer from 0 to "+(state.data.n-1n)+"." : "Complete key generation first.";
  if (s.id==="exponent") $("operation-hint").textContent = "Choose an integer greater than 1 and less than "+state.data.phi+".";
  for (const field of s.fields??[]) $("input-"+field).value = state.draft[field];
  clearError();
}

const computed = {
  primes:d=>[d.p!==undefined&&"p = "+d.p+" ("+ToyRSA.bits(d.p)+" bits)",d.q!==undefined&&"q = "+d.q+" ("+ToyRSA.bits(d.q)+" bits)"],
  modulus:d=>[d.n!==undefined&&d.p+" × "+d.q+" = "+d.n,d.n!==undefined&&"Modulus: "+ToyRSA.bits(d.n)+" bits"],
  totient:d=>[d.phi!==undefined&&"("+d.p+" − 1) × ("+d.q+" − 1) = "+d.phi],
  exponent:d=>[d.e!==undefined&&"gcd("+d.e+", "+d.phi+") = 1"],
  inverse:d=>[d.d!==undefined&&"d = "+d.d,d.d!==undefined&&d.e+" × "+d.d+" ≡ 1 (mod "+d.phi+")"],
  keys:d=>[d.key&&"Public  "+pair(d.e,d.n),d.key&&"Private "+pair(d.d,d.n)],
  share:d=>[d.shared&&"Bob → Alice  "+pair(d.e,d.n)],
  encrypt:d=>[d.cipher!==undefined&&d.message+"^"+d.e+" mod "+d.n+" = "+d.cipher],
  send:d=>[d.sent&&"Alice → Bob  c = "+d.cipher],
  decrypt:d=>[d.recovered!==undefined&&d.cipher+"^"+d.d+" mod "+d.n+" = "+d.recovered,d.verified&&d.recovered+" = "+d.message+" · Verified"],
  authority:d=>[d.certificate&&"Certificate: "+trustCases.trusted.identity,d.certificate&&"Subject public key: "+pair(d.e,d.n)],
  trust:d=>{
    const c = trustCases[state.draft.case];
    return ["Identity: "+c.identity,"Expected: bob.lab","Issuer: "+c.issuer,"Expires: "+c.expiry,"Lab date: "+clockDate,
      d.trust&&"Issuer "+(d.trust.issuer?"✓":"×")+"   Date "+(d.trust.date?"✓":"×")+"   Name "+(d.trust.name?"✓":"×")];
  }
};
function renderTheory() {
  const s = scenes[state.index];
  $("topic").innerHTML = icon("book")+s.phase;
  $("scene-title").textContent = s.title;
  document.querySelector(".theory").scrollTop = 0;
  $("objective").textContent = s.objective;
  $("explanation").textContent = s.body;
  const lines = [s.formula,...(computed[s.id]?.(state.data)??[])].filter(Boolean);
  $("formula").textContent = lines.join("\n");
  $("formula").hidden = !lines.length;
  renderInspection();
}
function renderInspection() {
  const s = scenes[state.index];
  const d = state.data;
  const target = inspectDescriptions[state.inspected];
  const panel = $("inspector");
  let title = "Educational model";
  let description = "Toy RSA uses tiny primes and no padding. It is insecure and unsuitable for protecting real information.";
  if (s.id==="trust" && d.trust) {
    title = Object.values(d.trust).every(Boolean) ? "Certificate trusted" : "Certificate rejected";
    description = trustCases[state.draft.case].reason;
  }
  if (target) [title,description]=target;
  panel.innerHTML = "<strong>"+title+"</strong><p>"+description+"</p>";
}
function visualStatus(s) {
  const d = state.data;
  if (s.id==="trust" && d.trust) return Object.values(d.trust).every(Boolean)?"All trust checks passed":"A trust check failed";
  if (s.id==="trust") return "Trust simulation · "+trustCases[state.draft.case].label;
  if (s.id==="decrypt" && d.recovered!==undefined) return d.verified?"Verified · recovered message matches":"Recovered message differs";
  if (s.id==="send" && d.sent) return "Ciphertext delivered to Bob";
  if (s.id==="encrypt" && d.cipher!==undefined) return "Ciphertext prepared · ready to send";
  if (s.id==="authority" && d.certificate) return "Illustrative certificate issued";
  if (s.id==="share" && d.shared) return "Alice has Bob’s public key";
  if (s.visual==="math" && state.done.has(s.id)) return s.id==="keys"?"Public and private keys generated":"Calculation committed";
  if (s.visual==="channel") return "Select a node to inspect it";
  return s.visual==="math"?"Select a value to inspect it":"Certificate policy simulation";
}
function renderVisual() {
  stopMotion();
  const s = scenes[state.index];
  const interactive = ["channel","math","trust"].includes(s.visual);
  $("instrument").classList.toggle("no-diagram",!interactive);
  $("diagram").classList.toggle("diagram-slot",interactive);
  $("visual-status").parentElement.hidden = !interactive;
  $("replay").parentElement.hidden = !interactive;
  $("scope-title").textContent = {
    channel:"Communication channel",math:"Key derivation",trust:"Certificate chain",quiz:"Knowledge assessment",summary:"Experiment record"
  }[s.visual];
  if (s.visual==="quiz") return renderQuiz();
  if (s.visual==="summary") return renderSummary();
  $("visual-status").textContent = visualStatus(s);
  const visible = {...state.data};
  const reveals = {p:2,q:2,n:3,phi:4,e:5,d:6,key:7,shared:8,message:9,cipher:9,sent:10,recovered:11,certificate:12,trust:13};
  for (const [key,index] of Object.entries(reveals)) {
    if (index>state.index) delete visible[key];
  }
  $("diagram").innerHTML = diagram(s.visual,visible,s.active??[],true);
  const entityNames = [...$("diagram").querySelectorAll("[data-entity]")];
  $("diagram").insertAdjacentHTML("beforeend",'<div class="entity-list" aria-label="Inspect diagram entities">'+
    entityNames.map(node=>'<button data-entity="'+node.dataset.entity+'" type="button" aria-pressed="false">'+node.getAttribute("aria-label").slice(8)+'</button>').join("")+'</div>');

}
function inspect(id) {
  state.inspected = id;
  $("diagram").querySelectorAll(".selected").forEach(node=>node.classList.remove("selected"));
  $("diagram").querySelector('[data-entity="'+id+'"] .nodeplate')?.classList.add("selected");
  $("diagram").querySelectorAll(".entity-list button").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.entity===id)));
  renderInspection();
}
function renderGuide() {
  if (window.Unified) Unified.progress();
  const s = scenes[state.index];
  $("step-buttons").innerHTML = scenes.map((step,i)=>{
    const current = i===state.index;
    const disabled = false;
    return '<button data-step="'+i+'" aria-label="Step '+(i+1)+', '+step.title+'" title="'+step.title+'" '+(current?'aria-current="step"':"")+
      (disabled?" disabled":"")+(state.done.has(step.id)?' class="visited"':"")+">"+String(i+1).padStart(2,"0")+"</button>";
  }).join("");
  $("progress").textContent = "Step "+(state.index+1)+" of "+scenes.length;
  $("prev").disabled = state.index===0;
  $("next").hidden = s.id==="summary";
  $("next").disabled = Boolean(s.action&&!state.done.has(s.id)) || (s.id==="assessment" && state.answers.size !== questions.length);
  $("next").innerHTML = (s.id==="assessment" ? "View summary" : "Next")+icon("arrow");
}
function renderQuiz(focusId) {
  const q = questions[state.q];
  const correct = state.answers.has(state.q);
  const picked = state.pick;
  const feedback = correct?q.good:picked===null?"":q.wrong[picked];
  $("diagram").innerHTML = '<div class="question"><div class="muted">Question '+(state.q+1)+' of '+questions.length+'</div>'+
    '<h2 id="question-title" tabindex="-1">'+q.prompt+'</h2><div class="choices">'+
    q.options.map((text,i)=>'<button type="button" data-answer="'+i+'" id="answer-'+i+'" aria-pressed="'+(correct?q.answer===i:picked===i)+'" '+(correct?"disabled":"")+'>'+icon(q.glyphs[i])+text+"</button>").join("")+'</div>'+
    '<div id="quiz-feedback" tabindex="-1" class="feedback '+(correct?"good":"bad")+'" aria-live="polite">'+(feedback?(correct?"Correct. ":"Try again. ")+feedback:"")+'</div>'+
    (state.hint?'<p id="quiz-hint">'+q.hint+'</p>':"")+
    '<div class="buttons">'+
    (!correct?'<button class="ghost hint-toggle" id="show-hint" data-action="hint" aria-expanded="'+state.hint+'">'+(state.hint?"Hide hint":"Show hint")+'</button>':"")+
    (!correct&&picked!==null?'<button class="ghost" data-action="retry">Clear answer</button>':"")+
    (correct&&state.q<questions.length-1?'<button class="primary" data-action="question" id="next-question">Next question '+icon("arrow")+'</button>':"")+
    '</div></div>';
  if (focusId) $(focusId)?.focus({preventScroll:true});
}
const ledger = rows => rows.map(([name,number])=>"<div><dt>"+name+"</dt><dd>"+number+"</dd></div>").join("");
function renderSummary() {
  const d = state.data;
  const certificate = !d.trust?"Not checked":Object.values(d.trust).every(Boolean)?"Trusted":"Rejected";
  const rows = [
    ["Prime p / q",d.p+" / "+d.q],["Modulus / totient",d.n+" / "+d.phi],
    ["Public key",pair(d.e,d.n)],["Private key (educational)",pair(d.d,d.n)],
    ["Original message",d.message],["Ciphertext",d.cipher],
    ["Recovered message",d.recovered],["Verification",d.verified===undefined?"Not executed":d.verified?"Verified":"Mismatch"],
    ["Certificate",certificate+" · "+trustCases[state.draft.case].label],["Assessment",state.answers.size+" / "+questions.length+" correct"]
  ];
  $("diagram").innerHTML = '<div class="results"><h2>Experiment summary</h2><dl>'+ledger(rows)+'</dl><div class="buttons">'+
    '<button class="primary" data-action="reset">Restart experiment</button><button data-action="retake">Retake assessment</button><button data-action="home">Return to library</button></div></div>';
}
function renderScene(focus=false) {
  $("lesson-sandbox").hidden = ![2,7,8,9,11,12,13,15].includes(state.index);
  state.inspected = null;
  renderVisual();
  renderTheory();
  renderOperation();
  renderGuide();
  motionButtons();
  if (focus) $("scene-title").focus({preventScroll:true});
}
function go(index) {
  state.index = index;
  renderScene(true);
}
function navigate(screen, lesson) { if(options&&typeof options.onNavigate==='function'&&options.onNavigate(screen,lesson)===true){return;}
  if (window.Unified) Unified.leave();
  Sandbox.beforeNavigate(screen);
  stopMotion();
  state.screen = screen;
  for (const id of ["entry","home","lab","sandbox","challenges","hardware","studio","playground","notebook","glossary","settings","documentation","pki"]) $(id).hidden = id!==screen;
  $("library").hidden = true;
  $("workspace-nav").hidden = screen==="entry";
  for (const button of $("workspace-nav").querySelectorAll("button")) {
    if (button.dataset.workspace===screen) button.setAttribute("aria-current","page");
    else button.removeAttribute("aria-current");
  }
  Sandbox.resume();
  if (screen==="lab") renderScene();
  $("open-lab").innerHTML = (options?.learning?.resume?"Resume Learning":"Start Learning")+icon("arrow");
  const title = {entry:"entry-title",home:"home-title",lab:"lab-title",sandbox:"sandbox-title",challenges:"challenges-title",hardware:"hardware-title",studio:"studio-title",playground:"playground-title",notebook:"notebook-title",glossary:"glossary-title",settings:"settings-title",documentation:"documentation-title",pki:"pki-title"}[screen];
  $(title).focus({preventScroll:true});
  window.scrollTo(0,0);
  if (window.Unified) Unified.enter(screen);
}
function buildNavigation() {
  const planned = names => names.map(name=>'<p>'+name+' <small class="muted">· Planned</small></p>').join("");
  $("domain-list").innerHTML = domains.map(([name,sub],i)=>'<details><summary><span>'+name+'</span><span>'+(i===0?"One lab available":"Planned")+
    '</span></summary><div class="domain-content">'+(i===0?
      '<details><summary>'+sub[0]+'</summary><div class="domain-content"><details><summary>Asymmetric encryption</summary><div class="domain-content"><button data-action="lab">Open RSA &amp; PKI lab '+icon("arrow")+'</button></div></details></div></details>'+planned(sub.slice(1)):
      planned(sub))+'</div></details>').join("");
  $("tree").innerHTML = domains.map(([name,sub],i)=>'<details '+(i===0?"open":"")+'><summary>'+name+'</summary><div class="treelevel">'+
    (i===0?'<details open><summary>'+sub[0]+'</summary><div class="treelevel"><small>Asymmetric encryption</small><button class="leaf" data-action="lab" aria-current="page">RSA &amp; PKI laboratory</button></div></details>':'')+
    sub.slice(i===0?1:0).map(label=>'<small>'+label+' · Planned</small>').join("")+'</div></details>').join("");
}
$("operation-form").addEventListener("submit",runOperation);
$("operation-form").addEventListener("input",event=>{
  const field = event.target.name;
  if (!field || state.draft[field]===event.target.value) return;
  state.draft[field]=event.target.value;
  if (field==="bits") return;
  invalidate(field);
  clearError();
  $("operation-hint").textContent = field==="message"&&state.data.n?"Choose an integer from 0 to "+(state.data.n-1n)+".":"Run this operation to continue.";
  refreshExperiment();
});
$("diagram").addEventListener("keydown",event=>{
  const target = event.target.closest("[data-entity]");
  if (target?.matches("g") && ["Enter"," "].includes(event.key)) {
    event.preventDefault();
    inspect(target.dataset.entity);
  }
});
$("reset-dialog").addEventListener("close",()=>{
  if ($("reset-dialog").returnValue!=="reset") return;
  stopMotion();
  state=initial();
  navigate("lab");
});
document.addEventListener("click",event=>{
  const entity = event.target.closest("[data-entity]");
  if (entity) return inspect(entity.dataset.entity);
  const button = event.target.closest("button");
  if (!button || button.disabled) return;
  if (button.dataset.step!==undefined) return go(Number(button.dataset.step));
  if (button.dataset.answer!==undefined) {
    state.pick=Number(button.dataset.answer);
    if (state.pick===questions[state.q].answer) state.answers.add(state.q);
    renderQuiz("quiz-feedback");
    return renderGuide();
  }
  switch(button.dataset.action) {
    case "brand": return navigate("entry");
    case "home": return navigate("home");
    case "lab":
    case "learn":
    case "sb-return": return navigate("lab");
    case "sandbox": return navigate("sandbox");
    case "challenges": return navigate("challenges");
    case "hardware": return navigate("hardware");
    case "sb-open": if(confirm("Open a snapshot of this lesson and replace the current Sandbox topology?")) return Sandbox.fromLesson(); return;
    case "sb-exit": return Sandbox.exitChallenge();
    case "prev": return go(state.index-1);
    case "next":
      if (!scenes[state.index].action && scenes[state.index].id!=="assessment") state.done.add(scenes[state.index].id);
      state.furthest = Math.max(state.furthest,state.index+1);
      return go(state.index+1);
    case "reset":
      $("reset-dialog").returnValue = "";
      return $("reset-dialog").showModal();
    case "pause":
      if (!state.motion) return;
      state.paused = !state.paused;
      state.animations.forEach(animation=>state.paused?animation.pause():animation.play());
      return motionButtons();
    case "replay": return playMotion();
    case "hint":
      state.hint = !state.hint;
      return renderQuiz("show-hint");
    case "retry":
      state.pick = null;
      return renderQuiz("answer-0");
    case "retake":
      state.answers.clear();
      state.q = 0;
      state.pick = null;
      state.hint = false;
      state.furthest = scenes.findIndex(s=>s.id==="assessment");
      return go(state.furthest);
    case "question":
      state.q++;
      state.pick = null;
      state.hint = false;
      return renderQuiz("question-title");
    case "prime-pair": {
      invalidate("p");
      const {p,q} = ToyRSA.generate(Number(state.draft.bits));
      state.draft.p = $("input-p").value = String(p);
      state.draft.q = $("input-q").value = String(q);
      clearError();
      $("operation-hint").textContent = "Two distinct "+state.draft.bits+"-bit primes generated. Use them to continue.";
      return refreshExperiment();
    }
  }
});

const example = ToyRSA.makeKey(61,53,17);
const exampleMessage = ToyRSA.encrypt(65,example);
const sample = {...example,...exampleMessage,key:example,shared:true,sent:true,recovered:ToyRSA.decrypt(exampleMessage.cipher,example)};
$("brandmark").innerHTML=icon("brand");
$("device").insertAdjacentHTML("afterbegin",icon("monitor"));
$("mode").insertAdjacentHTML("afterbegin",icon("monitor"));
$("crumb").innerHTML="Lab library "+icon("chevron")+" Cryptography "+icon("chevron")+" Traditional cryptography";
$("enter").insertAdjacentHTML("beforeend",icon("arrow"));
$("prev").insertAdjacentHTML("afterbegin",icon("back"));
$("replay").insertAdjacentHTML("afterbegin",icon("replay"));
$("preview-key").textContent="Public key "+pair(example.e,example.n);
$("preview-message-icon").innerHTML=icon("msg");
$("preview-output-icon").innerHTML=icon("lock");
$("preview-path").innerHTML=icon("arrow")+"<code>"+ "m^"+example.e+" mod "+example.n+"</code>";
$("preview-range").textContent="Enter a whole number from 0 to "+(example.n-1n)+".";
function updatePreview() {
  const input=$("preview-message");
  const error=$("preview-error");
  try {
    const {message,cipher}=ToyRSA.encrypt(input.value,example);
    const recovered=ToyRSA.decrypt(cipher,example);
    $("preview-output").value=String(cipher);
    $("preview-recovered").textContent=ToyRSA.verify(message,recovered)?"Verified · recovered "+recovered:"Recovered "+recovered;
    input.removeAttribute("aria-invalid");
    error.hidden=true;
    error.textContent="";
  } catch (invalid) {
    $("preview-output").value="—";
    $("preview-recovered").textContent="";
    input.setAttribute("aria-invalid","true");
    error.textContent=invalid.message;
    error.hidden=false;
  }
}
$("preview-message").addEventListener("input",updatePreview);
updatePreview();
$("home-art").innerHTML=diagram("math",sample,["public","private","e","d","n"]);
buildNavigation();
// A bounded model for simulated messages. All encryption uses the host's ToyRSA.
const VirtualLab = (() => {
  const types = {
    Alice:{role:"participant",icon:"person",purpose:"Prepare or receive a message and own an educational key pair."},
    Bob:{role:"participant",icon:"person",purpose:"Prepare or receive a message and own an educational key pair."},
    Eve:{role:"observer",icon:"eye",purpose:"See the payload only at an explicitly attached observation point."},
    Relay:{role:"relay",icon:"relay",purpose:"Forward a packet without changing its numerical payload."},
    CA:{role:"authority",icon:"cert",purpose:"Issue an illustrative certificate binding identity to a public key."}
  };
  const limit=14;
  const find=(s,id)=>s.nodes.find(n=>n.id===id);
  const name=(s,id)=>find(s,id)?.name??"Unassigned";
  const role=(s,id)=>types[find(s,id)?.type]?.role;
  const pairText=k=>k?"("+k.e+", "+k.n+")":"Not generated";
  let sequence=0;

  function add(s,type,x,y) {
    if (!types[type]||s.nodes.length>=limit) throw Error("The topology supports up to "+limit+" nodes.");
    const index=s.serial++;
    const number=(s.counters[type]??0)+1;
    s.counters[type]=number;
    const label=type==="CA"?"Campus CA":type;
    const slots=Array.from({length:24},(_,i)=>[110+190*(i%4),65+75*Math.floor(i/4)]);
    const slot=slots.find(([a,b])=>s.nodes.every(n=>Math.abs(n.x-a)>120||Math.abs(n.y-b)>52))??slots[index%24];
    const node={id:"n"+index,type,name:label+(number===1?"":" "+number),x:x??slot[0],y:y??slot[1],key:null};
    s.nodes.push(node);
    return node.id;
  }
  function connect(s,from,to,kind) {
    if (!find(s,from)||!find(s,to)) throw Error("Choose two existing endpoints.");
    if (from===to) throw Error("A node cannot connect to itself.");
    const a=role(s,from), b=role(s,to);
    if (kind==="observe") {
      if (!["participant","relay"].includes(a)||b!=="observer") throw Error("An observation link goes from a participant or Relay to Eve.");
    } else if (kind==="trust") {
      if (a!=="authority"||b!=="participant") throw Error("A certificate link goes from a Certificate Authority to a participant.");
    } else if (!["two","one"].includes(kind)||![a,b].every(r=>["participant","relay"].includes(r))) {
      throw Error("Data links join participants and relays. Use the observation or certificate link for other nodes.");
    }
    if (s.edges.some(e=>(e.from===from&&e.to===to)||(e.from===to&&e.to===from))) throw Error("These endpoints already have a connection. Remove it before changing its type.");
    s.edges.push({id:"l"+s.serial++,from,to,kind});
  }
  function remove(s,id) {
    s.nodes=s.nodes.filter(node=>node.id!==id);
    s.edges=s.edges.filter(edge=>edge.id!==id&&edge.from!==id&&edge.to!==id);
    if (s.from===id) s.from="";
    if (s.to===id) s.to="";
    if (s.selected===id) s.selected="";
  }
  function route(s,from,to) {
    if (from===to||role(s,from)!=="participant"||role(s,to)!=="participant") throw Error("Choose different communication participants as sender and recipient.");
    const visited=new Set([from]);
    const queue=[{nodes:[from],edges:[]}];
    for (const current of queue) {
      const last=current.nodes.at(-1);
      if (last===to) return current;
      for (const e of s.edges) {
        if (!["two","one"].includes(e.kind)) continue;
        const next=e.from===last?e.to:e.kind==="two"&&e.to===last?e.from:null;
        if (!next||visited.has(next)||(next!==to&&role(s,next)!=="relay")) continue;
        visited.add(next);
        queue.push({nodes:[...current.nodes,next],edges:[...current.edges,e.id]});
      }
    }
    throw Error("No data route reaches "+name(s,to)+". Connect the participants through relay or direct data links.");
  }
  function preset(id="exchange",draft={}) {
    const s={preset:id,nodes:[],edges:[],serial:1,counters:{},from:"",to:"",selected:"",view:{x:0,y:0,k:1},
      draft:{p:"5",q:"11",e:"3",message:"7",bits:"4",mode:"encrypted",trust:"trusted",require:false,scenario:"normal",...draft},
      status:"Configured",events:[],result:null,cert:null,record:null,challenge:null,origin:null};
    s.from=add(s,"Alice",145,205);
    const relay=add(s,"Relay",408,164);
    s.to=add(s,"Bob",674,205);
    connect(s,s.from,relay,"two");
    if (id!=="route") connect(s,relay,s.to,"two");
    if (id==="observe") connect(s,relay,add(s,"Eve",408,325),"observe");
    if (id==="certificate") connect(s,add(s,"CA",674,65),s.to,"trust");
    if (id==="route"||id==="observe") s.draft.mode="plain";
    return s;
  }
  const keyFor=s=>ToyRSA.makeKey(s.draft.p,s.draft.q,s.draft.e);
  function certificate(s,key) {
    const link=s.edges.find(e=>e.kind==="trust"&&e.to===s.to);
    if (!link) throw Error("Connect a Certificate Authority to the recipient using a certificate link.");
    const scenario=trustCases[s.draft.trust];
    const expected=name(s,s.to)+".lab";
    const actual={
      authority:link.from,holder:s.to,edge:link.id,subject:s.draft.trust==="mismatch"?"Other participant.lab":expected,
      issuer:s.draft.trust==="untrusted"?"Unlisted authority":name(s,link.from),key:pairText(key),
      start:"2028-06-30",expiry:scenario.expiry,signature:true
    };
    const checks={Issuer:actual.issuer===name(s,link.from),Identity:actual.subject===expected,
      Validity:actual.start<=clockDate&&clockDate<=actual.expiry,Signature:actual.signature};
    const problems={Issuer:"The issuer is absent from the simulated trust store.",Identity:"The subject differs from the expected recipient.",
      Validity:"The certificate is outside its validity period at the lab clock.",Signature:"The illustrative signature check failed."};
    return {...actual,expected,checks,passed:Object.values(checks).every(Boolean),
      explanation:Object.keys(checks).filter(check=>!checks[check]).map(check=>problems[check]).join(" ")||
        "The certificate binds the expected identity to the recipient’s public key. The CA signs with its private key. Verification uses the issuer’s public key. The signature check is illustrative."};
  }
  function prepare(s,task) {
    if (role(s,s.to)!=="participant") throw Error("Choose a participant as recipient.");
    const secure=s.draft.mode==="encrypted";
    const path=task==="send"?route(s,s.from,s.to):null;
    const needsKey=task!=="send"||secure;
    const k=needsKey?keyFor(s):null;
    const cert=task==="trust"||(secure&&s.draft.require&&task==="send")?certificate(s,k):null;
    const blocked=task==="send"&&cert&&!cert.passed;
    const reverse=secure&&path&&!blocked?route(s,s.to,s.from):null;
    const input=task==="send"?ToyRSA.integer(s.draft.message,"Message"):null;
    const encoded=secure&&path?ToyRSA.encrypt(input,k):null;
    const originalPayload=path?(secure?encoded.cipher:input):null;
    let payload=originalPayload;
    const now=Date.now();
    const runId="virtual-"+now.toString(36)+"-"+(++sequence);
    const events=[];
    function emit(type,text,node=null,edge=null,from=null,to=null,mark=null,values={}) {
      events.push({version:1,runId,sequence:events.length+1,timestamp:new Date().toISOString(),origin:"virtual",
        type,text,node,edge,from,to,mark,values});
    }
    if (k) emit("KEY_PAIR_GENERATED",name(s,s.to)+" generated an educational RSA key pair "+pairText(k)+".",s.to,null,null,null,"Keys",{publicKey:pairText(k)});
    if (cert) {
      emit("CERTIFICATE_REQUESTED",name(s,s.to)+" requested an identity binding from "+name(s,cert.authority)+".",cert.authority,cert.edge,s.to,cert.authority,"Request");
      emit("CERTIFICATE_ISSUED",cert.issuer+" issued an illustrative certificate for "+cert.subject+".",s.to,cert.edge,cert.authority,s.to,"Certificate",{subject:cert.subject,publicKey:cert.key});
      emit("CERTIFICATE_PRESENTED",name(s,s.to)+" presented the certificate for this trust check.",s.to,null,null,null,"Present");
      emit("TRUST_EVALUATED",(cert.passed?"Certificate trusted. ":"Certificate rejected. ")+cert.explanation,s.to,null,null,null,cert.passed?"Trusted":"Rejected",cert.checks);
    }
    const result={runId,task,mode:s.draft.mode,path:null,key:k,input:null,payload:null,recovered:null,verified:false,cert,blocked,observations:[],from:s.from,to:s.to};
    if (!path||blocked) return {events,result};
    if (reverse) reverse.edges.forEach((edge,i)=>emit("PUBLIC_KEY_SHARED",
      name(s,reverse.nodes[i])+" passed public key "+pairText(k)+" to "+name(s,reverse.nodes[i+1])+".",
      reverse.nodes[i+1],edge,reverse.nodes[i],reverse.nodes[i+1],"Public key",{publicKey:pairText(k)}));
    emit("MESSAGE_PREPARED",name(s,s.from)+" prepared plaintext "+input+".",s.from,null,null,null,"m = "+input,{input});
    if (secure) emit("MESSAGE_ENCRYPTED",input+"^"+k.e+" mod "+k.n+" = "+payload+".",s.from,null,null,null,"c = "+payload,{input,payload});
    const label=secure?"ciphertext":"plaintext";
    function observed(point) {
      for (const link of s.edges.filter(e=>e.kind==="observe"&&e.from===point)) {
        emit("PAYLOAD_OBSERVED",name(s,link.to)+" observed "+label+" "+payload+" at "+name(s,point)+".",link.to,link.id,point,link.to,label+" "+payload,{payload,mode:s.draft.mode,point});
        result.observations.push({node:link.to,point,payload,mode:s.draft.mode});
      }
    }
    observed(s.from);
    path.edges.forEach((edge,i)=>{
      const from=path.nodes[i],to=path.nodes[i+1];
      if(i===0&&secure&&s.draft.scenario==="tamper"){payload=(payload+1n)%k.n;emit("PAYLOAD_MODIFIED","Ciphertext modified in transit from "+originalPayload+" to "+payload+".",to,edge,from,to,"Modified "+payload,{payload});}
      emit(i?"PACKET_FORWARDED":"PACKET_SENT",name(s,from)+" "+(i?"forwarded":"sent")+" "+label+" "+payload+" to "+name(s,to)+".",to,edge,from,to,label+" "+payload,{payload});
      if (i<path.edges.length-1) emit("RELAY_RECEIVED",name(s,to)+" received "+label+" "+payload+".",to,null,null,null,"Received",{payload});
      observed(to);
    });
    emit("PACKET_RECEIVED",name(s,s.to)+" received "+label+" "+payload+".",s.to,null,null,null,"Received",{payload});
    const recovered=secure?ToyRSA.decrypt(payload,k):payload;
    if (secure) emit("MESSAGE_DECRYPTED",name(s,s.to)+" decrypted "+payload+" locally to "+recovered+" with the private key.",s.to,null,null,null,"m′ = "+recovered,{recovered});
    const verified=ToyRSA.verify(input,recovered);
    emit("MESSAGE_VERIFIED",verified?"The delivered value matches the original.":"The delivered value differs from the original.",s.to,null,null,null,verified?"Verified":"Mismatch",{verified});
    Object.assign(result,{path,input,payload,originalPayload,recovered,verified,scenario:s.draft.scenario});
    return {events,result};
  }

  const virtual={available:true,capabilities:["keys","send","trust"],prepare};
  const physical={available:false,reason:"No physical hardware connected. Device specifications, a supported interface and authorized validation are pending.",
    prepare(){throw Error(this.reason);}};

  const challenges=[
    {id:"route",preset:"route",title:"Establish a route",difficulty:"Introductory",objective:"Deliver a plaintext message to Bob.",hint:"Complete the data link between Relay and Bob, then run a plaintext experiment."},
    {id:"protect",preset:"exchange",title:"Protect a message",difficulty:"Introductory",objective:"Encrypt for Bob and verify the recovered value.",hint:"Choose RSA encrypted and use a valid recipient key. The public key needs a return route."},
    {id:"compare",preset:"observe",title:"Compare visible payloads",difficulty:"Applied",objective:"Observe both modes at Eve using the same message, then identify what Eve received.",hint:"Run plaintext and RSA encrypted with the same input. Use a message and key that produce different payloads."},
    {id:"certificate",preset:"certificate",title:"Establish certificate trust",difficulty:"Applied",objective:"Check the certificate and satisfy all illustrative trust checks.",hint:"Inspect the issuer, identity and date. Select a trusted certificate and run the certificate check."}
  ];
  function assess(s,result) {
    const c=s.challenge;
    if (!c||c.done) return;
    if (c.id==="route") c.done=Boolean(result.path&&result.verified&&result.mode==="plain");
    if (c.id==="protect") c.done=Boolean(result.path&&result.verified&&result.mode==="encrypted"&&result.key);
    if (c.id==="certificate") c.done=Boolean(result.cert?.passed);
    if (c.id==="compare"&&result.path&&result.verified&&result.observations.length) {
      c.runs[result.mode+"-"+result.input]=result;
      const plain=c.runs["plain-"+result.input];
      const secure=c.runs["encrypted-"+result.input];
      if (plain&&secure&&plain.payload!==secure.payload&&plain.observations.some(a=>secure.observations.some(b=>a.node===b.node&&a.point===b.point))) {
        c.prompt={plain:plain.payload,encrypted:secure.payload};
      }
    }
  }
  return {types,limit,add,connect,remove,route,preset,find,name,role,keyFor,pairText,virtual,physical,challenges,assess};
})();


// Sandbox state is independent of the guided lesson. Only the bridge imports data.
const Sandbox = (() => {
  const {types,find,name,role,pairText}=VirtualLab;
  const $sb=id=>$("sb-"+id);
  const presets={keys:"RSA key generation",exchange:"Message exchange",observe:"Plaintext vs. ciphertext",certificate:"Certificate trust"};
  const glyphs={
    eye:'<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
    relay:'<rect x="3" y="9" width="18" height="10" rx="2"/><path d="M7 14h.01M11 14h.01M15 14h2M8 9V5m8 4V5"/>'
  };
  const markIcon=(key,x=0,y=0)=>glyphs[key]
    ?'<svg x="'+x+'" y="'+y+'" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">'+glyphs[key]+'</svg>'
    :svgIcon(key,x,y,"currentColor");
  const htmlIcon=key=>glyphs[key]?markIcon(key):icon(key);
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const graph=$sb("canvas"), layer=$sb("view"), packet=$sb("packet");
  const draftFields=["p","q","e","message","bits","mode","trust","require","scenario"];
  const completed=new Set();
  let free=VirtualLab.preset(),s=free,completionAction="",run=null,raf=0,gesture=null,eventDetail=null;
  let priorFree=null;
  const active=()=>Boolean(run);
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  // Keep the whole editable world recoverable at the minimum zoom.
  const worldX=x=>clamp(x,-260,1080), worldY=y=>clamp(y,-130,540);
  function error(message="") {
    $sb("error").textContent=message;
    $sb("error").hidden=!message;
  }
  function invalidate(message="Configuration updated") {
    cancel(false);
    s.result=null; s.cert=null; s.record=null; s.events=[];
    s.status=message;eventDetail=null;
    error();
    renderRecord();renderInspector();renderStatus();positionGraph();
  }

  function optionList(select,items,selected,placeholder="Choose a node") {
    select.innerHTML='<option value="">'+placeholder+'</option>'+items.map(n=>'<option value="'+n.id+'">'+n.name+'</option>').join("");
    select.value=items.some(n=>n.id===selected)?selected:"";
  }
  function controls() {
    const participants=s.nodes.filter(n=>types[n.type].role==="participant");
    optionList($sb("from"),participants,s.from);
    optionList($sb("to"),participants,s.to);
    for (const [field,fallback] of [["link-from",s.from],["link-to",s.to]]) {
      const select=$sb(field);
      optionList(select,s.nodes,select.value||fallback);
    }
    for (const field of draftFields) {
      const control=$sb(field);
      if (field==="require") control.checked=s.draft[field];
      else control.value=s.draft[field];
    }
    $sb("preset").value=s.preset in presets?s.preset:"exchange";
    $sb("exit").hidden=!s.challenge;
    $sb("origin").hidden=!s.origin;
    $sb("origin").textContent=s.origin?"From your lesson · "+s.origin.title:"";
    $sb("link-kind").value="two";
    $sb("palette").querySelectorAll("button").forEach(b=>b.disabled=s.nodes.length>=VirtualLab.limit);
  }

  function paintGraph() {
    $sb("link-list").innerHTML=s.edges.map(e=>'<button class="ghost" data-select="'+e.id+'">'+name(s,e.from)+(e.kind==="two"?" ↔ ":" → ")+name(s,e.to)+"</button>").join("")||"<p>No connections yet.</p>";
    $sb("edges").innerHTML=s.edges.map(e=>'<g role="button" tabindex="0" aria-label="Inspect '+name(s,e.from)+' to '+name(s,e.to)+' link" data-edge="'+e.id+'" class="sb-edge '+e.kind+'"><path class="sb-edge-hit"/><path class="sb-edge-line"'+(e.kind==="one"?' marker-end="url(#sb-arrow)"':"")+'/></g>').join("");
    $sb("nodes").innerHTML=s.nodes.map(n=>'<g role="button" tabindex="0" aria-label="Inspect '+n.name+'" data-node="'+n.id+'" class="sb-node '+types[n.type].role+'">'+
      '<rect x="-64" y="-28" width="128" height="56" rx="10"/>'+markIcon(types[n.type].icon,-51,-10)+
      '<text x="-22" y="5" font-size="'+(n.name.length>14?11:14)+'">'+n.name+'</text></g>').join("");
    positionGraph();
  }
  function positionGraph() {
    const {x,y,k}=s.view;
    layer.setAttribute("transform","translate("+x+" "+y+") scale("+k+")");
    $sb("zoom").textContent=Math.round(k*100)+"%";
    const event=run?.plan.events[run.index];
    const path=run?.plan.result.path?.edges??s.result?.path?.edges??[];
    for (const g of $sb("nodes").children) {
      const n=find(s,g.dataset.node);
      if (!n) continue;
      g.setAttribute("transform","translate("+n.x+" "+n.y+")");
      g.classList.toggle("selected",s.selected===n.id);
      g.classList.toggle("live",active()&&event?.node===n.id);
      g.setAttribute("aria-pressed",String(s.selected===n.id));
    }
    for (const g of $sb("edges").children) {
      const e=s.edges.find(i=>i.id===g.dataset.edge);
      if (!e) continue;
      const a=find(s,e.from),b=find(s,e.to);
      const dx=b.x-a.x,dy=b.y-a.y;
      const trim=Math.min(.44,1/Math.max(Math.abs(dx)/65,Math.abs(dy)/29,1));
      const d="M"+(a.x+trim*dx)+" "+(a.y+trim*dy)+"L"+(b.x-trim*dx)+" "+(b.y-trim*dy);
      for(const p of g.children) p.setAttribute("d",d);
      g.classList.toggle("selected",s.selected===e.id);
      g.classList.toggle("route",path.includes(e.id));
      g.classList.toggle("live",active()&&event?.edge===e.id);
      g.setAttribute("aria-pressed",String(s.selected===e.id));
    }
  }
  function renderStatus() {
    const status=$sb("status");
    status.textContent=s.status;
    status.dataset.executionState=run?.paused||run?.manual?"paused":run?"running":s.status.startsWith("Invalid")?"invalid":s.status.startsWith("Cancelled")?"cancelled":s.result?.blocked?"failed":s.status.startsWith("Completed")?"completed":"ready";
    status.dataset.runId=run?.plan.result.runId??s.record?.result.runId??"";
    $sb("pause").disabled=!run||run.manual;
    $sb("pause").textContent=run?.paused?"Resume":"Pause";
    $sb("run").disabled=!!run&&!run.manual;
    $sb("step").disabled=!!run&&!run.manual;
    $sb("step").textContent=run?.manual?eventLabel(run.plan.events[run.index]?.type):"Step operation";
    $sb("cancel").disabled=!run;
    $sb("replay").disabled=!!run||!s.record;
  }
  const eventLabel=type=>({
    KEY_PAIR_GENERATED:"Generate keys",CERTIFICATE_REQUESTED:"Request certificate",CERTIFICATE_ISSUED:"Issue certificate",
    CERTIFICATE_PRESENTED:"Present certificate",TRUST_EVALUATED:"Check trust",PUBLIC_KEY_SHARED:"Share public key",
    MESSAGE_PREPARED:"Prepare message",MESSAGE_ENCRYPTED:"Encrypt message",PACKET_SENT:"Send packet",
    PACKET_FORWARDED:"Forward packet",RELAY_RECEIVED:"Receive at relay",PAYLOAD_OBSERVED:"Observe payload",
    PACKET_RECEIVED:"Receive packet",MESSAGE_DECRYPTED:"Decrypt message",MESSAGE_VERIFIED:"Verify message"
  })[type]??"Step operation";
  const ledger=rows=>"<dl>"+rows.map(([label,value])=>"<div><dt>"+label+"</dt><dd>"+value+"</dd></div>").join("")+"</dl>";
  const certRows=cert=>[["Subject",cert.subject],["Issuer",cert.issuer],["Public key",cert.key],
    ["Validity",cert.start+" to "+cert.expiry],["Lab clock",clockDate],...Object.entries(cert.checks).map(([k,v])=>[k+" check",v?"Passed":"Failed"])];
  function renderRecord() {
    const r=s.result;
    let result=run?'<p>Results appear when the experiment completes.</p>':'<p>Run an experiment to see its computed results.</p>';
    if (r) {
      const mode=r.mode==="encrypted"?"RSA encrypted":"Plaintext";
      const rows=[["Execution","Virtual · "+(r.task==="trust"?"Certificate trust":r.task==="keys"?"Key generation":mode)]];
      if (r.path) rows.push(["Route",r.path.nodes.map(id=>name(s,id)).join(" → ")],["Original",r.input],
        ["Generated payload",r.originalPayload],["Transmitted "+(r.mode==="encrypted"?"ciphertext":"plaintext"),r.payload],["Delivered",r.recovered],["Verification",r.verified?"Matched":"Mismatch"]);
      if (r.key) rows.push(["Public key",pairText(r.key)]);
      if (r.cert) rows.push(["Certificate",r.cert.passed?"Trusted":"Rejected"]);
      const message=r.blocked?"Encrypted delivery was blocked by failed trust checks.":r.path?(r.mode==="plain"
        ?"Observers at attached points see the original numerical message.":"Observers at attached points see the ciphertext. Tiny textbook RSA parameters offer no meaningful protection.")
        :r.cert?.explanation??"The private key remains with its owner. Select the recipient to inspect the derivation.";
      result=ledger(rows)+"<p>"+message+"</p>";
    }
    $sb("result").innerHTML=result;
    $sb("events").innerHTML=s.events.map((e,i)=>'<li><button class="ghost" data-log="'+i+'"><span class="mono">'+String(e.sequence).padStart(2,"0")+'</span><span>'+e.text+'</span></button></li>').join("");
    const query=$sb("log-filter").value.toLowerCase();
    $sb("events").querySelectorAll("li").forEach((li,i)=>li.hidden=!JSON.stringify(s.events[i],(_,v)=>typeof v==="bigint"?String(v):v).toLowerCase().includes(query));
    $sb("log-empty").hidden=s.events.length>0;
  }
  function renderInspector() {
    const pane=$sb("inspector");
    const n=find(s,s.selected),edge=s.edges.find(e=>e.id===s.selected);
    let title="Current experiment",body="",note="rsa";
    let path=null;
    try { path=VirtualLab.route(s,s.from,s.to); } catch {}
    if (eventDetail) {
      title=eventLabel(eventDetail.type);
      body="<p>"+eventDetail.text+"</p>"+ledger([["Event",eventDetail.type],["Run",eventDetail.runId],["Origin",eventDetail.origin],...(eventDetail.edge?[["Connection",eventDetail.edge]]:[])]);
    } else if (n) {
      const type=types[n.type];
      const links=s.edges.filter(e=>e.from===n.id||e.to===n.id).map(e=>name(s,e.from===n.id?e.to:e.from));
      const last=[...s.events].reverse().find(e=>e.node===n.id||e.from===n.id);
      title=n.name;
      body="<p>"+type.purpose+"</p>"+ledger([["Connected to",links.join(", ")||"No links"],["Last operation",last?.text??"Awaiting an experiment"]]);
      if (type.role==="participant") {
        body+=ledger([["Public key",pairText(n.key)],["Private key","Held by "+n.name]]);
        if (n.key) {
          const k=n.key;
          body+='<details class="sb-math"><summary>Owner’s RSA mathematics</summary>'+
          '<div class="readout mono">p = '+k.p+' · q = '+k.q+'\nn = '+k.p+' × '+k.q+' = '+k.n+'\nφ(n) = ('+k.p+' − 1) × ('+k.q+' − 1) = '+k.phi+
          '\ngcd('+k.e+', '+k.phi+') = '+ToyRSA.gcd(k.e,k.phi)+'\nd = '+k.d+' · '+k.e+' × '+k.d+' ≡ 1 mod '+k.phi+'</div></details>';
        }
      }
      if (type.role==="relay") body+=ledger([["Path participation",path?.nodes.includes(n.id)?"On the current route":"Outside the current route"]]);
      if (type.role==="observer") {
        const points=s.edges.filter(e=>e.kind==="observe"&&e.to===n.id).map(e=>name(s,e.from));
        const observed=[...s.events].reverse().find(e=>e.type==="PAYLOAD_OBSERVED"&&e.node===n.id);
        body+=ledger([["Observation points",points.join(", ")||"No observation links"],["Visible payload",observed?observed.mark:"Nothing observed"]])+
          "<p>Observation is local to these virtual links. Textbook RSA is insecure.</p>";
      }
      if (s.cert&&(s.cert.authority===n.id||s.cert.holder===n.id)) {
        body+=ledger(certRows(s.cert))+"<p>"+s.cert.explanation+"</p>";
        note="certificate trust";
      }
      if (type.role==="authority") note="certificate trust";
      body+='<div class="sb-actions"><label class="sb-field">Node name<input id="sb-rename" maxlength="40" value="'+n.name+'"></label><button data-sb="rename">Rename</button><button data-sb="remove">Remove node</button></div>';
    } else if (edge) {
      title=name(s,edge.from)+(edge.kind==="two"?" ↔ ":" → ")+name(s,edge.to);
      body=ledger([["Link type",{two:"Two-way data",one:"One-way data",observe:"Observation point",trust:"Certificate link"}[edge.kind]],
        ["Status","Connected"],["Current data route",path?.edges.includes(edge.id)?"Included":"Outside route"],
        ["Last event",[...s.events].reverse().find(e=>e.edge===edge.id)?.text??"No traffic yet"]])+
        '<div class="sb-actions"><button data-sb="remove">Remove connection</button></div>';
    } else {
      body=ledger([["Mode",s.draft.mode==="encrypted"?"RSA encrypted":"Plaintext"],["Sender",name(s,s.from)],["Recipient",name(s,s.to)],
        ["Route",path?path.nodes.map(id=>name(s,id)).join(" → "):"No route"],["Next action",path?"Run or step through the experiment.":"Choose participants and connect a data path."]]);
    }
    if (document.body.dataset.sandboxTheme==="perplexity") body+='<div class="sb-actions"><button data-sb="concept" data-query="'+note+'">Read related notes</button></div>';
    pane.innerHTML="<h3>"+title+"</h3>"+body;
  }

  function challengePanel() {
    const panel=$sb("challenge"),c=s.challenge;
    panel.hidden=!c;
    if (!c) return;
    const definition=VirtualLab.challenges.find(item=>item.id===c.id);
    const quiz=c.prompt&&!c.done?'<p>Which payload did Eve see during the encrypted run?</p><div class="sb-actions"><button data-sb="answer" data-value="'+c.prompt.plain+'">'+c.prompt.plain+'</button><button data-sb="answer" data-value="'+c.prompt.encrypted+'">'+c.prompt.encrypted+'</button></div>':"";
    panel.innerHTML="<strong>"+definition.title+"</strong><p>"+(c.done?"Objective completed. "+definition.objective:definition.objective)+"</p>"+
      (c.hint?"<p>"+definition.hint+"</p>":"")+quiz+(c.feedback?"<p role='status'>"+c.feedback+"</p>":"")+
      '<div class="sb-actions"><button data-sb="hint">'+(c.hint?"Hide hint":"Show hint")+'</button><button data-sb="retry">Reset challenge</button></div>';
  }
  function render() {
    controls();paintGraph();renderStatus();renderInspector();renderRecord();challengePanel();
  }
  function syncSelection(id) {
    s.selected=id;
    eventDetail=null;
    positionGraph();renderInspector();
  }

  function cancel(visible=true) {
    if (!run) return;
    cancelAnimationFrame(raf);
    raf=0;run=null;packet.setAttribute("hidden","");
    if (visible) {
      s.status="Cancelled · no further events";
      renderStatus();positionGraph();
    }
  }
  function start(task,manual=false,replay=false) {
    error();
    if (run&&manual&&run.manual) return commit();
    if (run&&!manual&&run.manual&&task==="send") {
      run.manual=false;
      s.status="Running · Virtual";
      renderStatus();
      return schedule();
    }
    if (run) {error("Finish or cancel the current experiment first.");return;}
    let plan;
    s.status="Validating";
    renderStatus();
    try { plan=replay?s.record:VirtualLab.virtual.prepare(s,task); }
    catch (ex) {
      s.status="Invalid configuration"; error(ex.message); renderStatus();return;
    }
    if (!plan) return;
    s.status=replay?"Replaying · Virtual":manual?"Guided execution":"Running · Virtual";
    s.events=[];eventDetail=null;
    if (!replay) {s.result=null;s.cert=null;s.record=null;}
    run={plan,index:0,elapsed:0,last:null,paused:false,manual,replay};
    renderRecord();renderInspector();renderStatus();positionGraph();
    if (manual) commit();
    else schedule();
  }
  function complete() {
    const {plan,replay}=run;
    s.result=plan.result;s.record=plan;s.cert=plan.result.cert;
    s.status=plan.result.blocked?"Blocked · certificate rejected":"Completed · Virtual";
    if (!replay) VirtualLab.assess(s,s.result);
    if (s.challenge?.done) completed.add(s.challenge.id);
    cancel(false);
    renderRecord();renderInspector();renderStatus();positionGraph();challengePanel();
  }
  function commit() {
    if (!run) return;
    const event=run.plan.events[run.index];
    if (!event) return complete();
    if (!run.replay) event.timestamp=new Date().toISOString();
    s.events.push(event);
    if (!run.replay && event.type==="KEY_PAIR_GENERATED") find(s,event.node).key={...run.plan.result.key};
    if (!run.replay && event.type==="TRUST_EVALUATED") s.cert=run.plan.result.cert;
    run.index++;
    run.elapsed=0;run.last=null;packet.setAttribute("hidden","");
    if (!run.manual) s.status=(run.replay?"Replaying · ":"Running · ")+eventLabel(run.plan.events[run.index]?.type);
    if (run.index===run.plan.events.length) return complete();
    renderRecord();renderInspector();renderStatus();positionGraph();
  }
  function drawPacket(event,fraction) {
    const to=find(s,event.node),a=find(s,event.from),b=find(s,event.to);
    if (!event.mark||!to) {packet.setAttribute("hidden","");return;}
    const p=a&&b?{x:a.x+(b.x-a.x)*fraction,y:a.y+(b.y-a.y)*fraction}:to;
    packet.removeAttribute("hidden");
    packet.dataset.kind=event.type;
    packet.setAttribute("transform","translate("+p.x+" "+(p.y-42)+")");
    packet.querySelector("text").textContent=event.mark;
  }
  function tick(time) {
    raf=0;
    if (!run||run.paused||run.manual) return;
    if (run.last!==null) run.elapsed+=Math.min(time-run.last,70);
    run.last=time;
    const event=run.plan.events[run.index];
    const duration=event.from?570:240;
    const fraction=clamp(run.elapsed/duration,0,1);
    drawPacket(event,fraction);
    if (fraction===1) commit();
    if (run) raf=requestAnimationFrame(tick);
  }
  function schedule() {
    if (!run||run.paused||run.manual||raf) return;
    if (motion.matches) {
      while (run) commit();
      return;
    }
    raf=requestAnimationFrame(tick);
  }
  function pause() {
    if (!run) return;
    run.paused=!run.paused;
    run.last=null;
    if (run.paused) {
      cancelAnimationFrame(raf);
      raf=0;
    } else schedule();
    s.status=run?.paused?"Paused · Virtual":run?.replay?"Replaying · Virtual":"Running · Virtual";
    renderStatus();
  }
  motion.addEventListener("change",()=>{if (motion.matches&&run&&!run.paused&&!run.manual) {cancelAnimationFrame(raf);raf=0;schedule();}});

  function point(event) {
    return new DOMPoint(event.clientX,event.clientY).matrixTransform(graph.getScreenCTM().inverse());
  }
  function changeZoom(k,p={x:410,y:205}) {
    const v=s.view, next=clamp(k,.45,2.5);
    v.x=p.x-(p.x-v.x)*next/v.k;v.y=p.y-(p.y-v.y)*next/v.k;v.k=next;
    positionGraph();
  }
  function resetView() {s.view={x:0,y:0,k:1};positionGraph();}
  function fit() {
    if (!s.nodes.length) return resetView();
    const xs=s.nodes.map(n=>n.x),ys=s.nodes.map(n=>n.y);
    const [x1,x2,y1,y2]=[Math.min(...xs)-70,Math.max(...xs)+70,Math.min(...ys)-39,Math.max(...ys)+39];
    const k=clamp(Math.min(745/(x2-x1),350/(y2-y1)),.45,2.5);
    s.view={x:410-(x1+x2)*k/2,y:205-(y1+y2)*k/2,k};
    positionGraph();
  }
  graph.addEventListener("pointerdown",event=>{
    if (event.button!==0) return;
    const edge=event.target.closest("[data-edge]");
    if (edge) {edge.focus();syncSelection(edge.dataset.edge);return;}
    const group=event.target.closest("[data-node]"),n=find(s,group?.dataset.node);
    if (group) {group.focus();syncSelection(n.id);}
    else syncSelection("");
    const p=point(event);
    gesture={id:event.pointerId,node:n,x:p.x,y:p.y,startX:n?.x??s.view.x,startY:n?.y??s.view.y};
    graph.setPointerCapture(event.pointerId);
  });
  graph.addEventListener("pointermove",event=>{
    if (gesture?.id!==event.pointerId) return;
    const p=point(event),g=gesture;
    if (g.node) {
      g.node.x=worldX(g.startX+(p.x-g.x)/s.view.k);
      g.node.y=worldY(g.startY+(p.y-g.y)/s.view.k);
    } else {
      s.view.x=clamp(g.startX+p.x-g.x,-2200,2200);
      s.view.y=clamp(g.startY+p.y-g.y,-1800,1800);
    }
    positionGraph();
  });
  for (const ev of ["pointerup","pointercancel","lostpointercapture"]) graph.addEventListener(ev,()=>gesture=null);
  graph.addEventListener("wheel",event=>{
    if (!event.ctrlKey&&!event.metaKey) return;
    event.preventDefault();
    changeZoom(s.view.k*(event.deltaY<0?1.12:1/1.12),point(event));
  },{passive:false});
  graph.addEventListener("keydown",event=>{
    const group=event.target.closest("[data-node],[data-edge]");
    if (!group) return;
    if ([" ","Enter"].includes(event.key)) {
      event.preventDefault();syncSelection(group.dataset.node??group.dataset.edge);
    }
    const offset={ArrowLeft:[-14,0],ArrowRight:[14,0],ArrowUp:[0,-14],ArrowDown:[0,14]}[event.key];
    const n=find(s,group.dataset.node);
    if (n&&offset) {
      event.preventDefault();
      n.x=worldX(n.x+offset[0]);n.y=worldY(n.y+offset[1]);positionGraph();
    }
  });
  graph.addEventListener("dragover",event=>event.preventDefault());
  graph.addEventListener("drop",event=>{
    event.preventDefault();
    const type=event.dataTransfer.getData("text/plain");
    if (!Object.hasOwn(types,type)) return;
    const p=point(event);
    addNode(type,(p.x-s.view.x)/s.view.k,(p.y-s.view.y)/s.view.k);
  });
  function addNode(type,x,y) {
    try {
      s.selected=VirtualLab.add(s,type,x===undefined?undefined:worldX(x),y===undefined?undefined:worldY(y));
      invalidate();
      render();
    } catch (ex) {error(ex.message);}
  }
  function replace(model) {
    cancel(false);
    gesture=null;eventDetail=null;error();
    s=model;
    if (!s.challenge&&!priorFree) free=s;
    render();
  }
  function openChallenge(id) {
    const def=VirtualLab.challenges.find(c=>c.id===id);
    if (!def) return;
    cancel();
    if (!priorFree) priorFree=free;
    const model=VirtualLab.preset(def.preset);
    model.challenge={id,done:false,hint:false,runs:{},prompt:null,feedback:""};
    replace(model);
    if (state.screen!=="sandbox") navigate("sandbox");
  }
  function loadPreset(id,empty=false) {
    const model=VirtualLab.preset(id);
    if (empty) {model.nodes=[];model.edges=[];model.from="";model.to="";}
    model.challenge=s.challenge;
    model.origin=s.origin;
    if (model.challenge&&!model.challenge.done) {
      model.challenge.runs={};model.challenge.prompt=null;model.challenge.feedback="";
    }
    replace(model);
  }
  function fromLesson() {
    if (priorFree) {replace(priorFree);priorFree=null;s=free;}
    const scene=scenes[state.index],d=state.data;
    const preset=["authority","trust"].includes(scene.id)?"certificate":state.index<8?"keys":"exchange";
    const validInput=Object.fromEntries(["p","q","e","message"].map(field=>[field,String(d[field]??state.draft[field])]));
    const model=VirtualLab.preset(preset,{...validInput,bits:state.draft.bits,trust:state.draft.case});
    model.origin={id:scene.id,title:scene.title,cipher:d.cipher===undefined?null:String(d.cipher)};
    if (d.key) find(model,model.to).key=VirtualLab.keyFor(model);
    replace(model);
    navigate("sandbox");
  }
  function beforeNavigate(screen) {
    if (screen!=="sandbox") cancel();
  }
  function showChallenges() {
    $sb("challenge-list").innerHTML=VirtualLab.challenges.map(c=>'<article><div><p>'+c.difficulty+(completed.has(c.id)?" · Completed":"")+'</p><h2>'+c.title+'</h2><p>'+c.objective+'</p></div><button data-start="'+c.id+'">Start challenge '+icon("arrow")+'</button></article>').join("");
  }
  function onAction(action,button) {
    try {
      switch(action) {
        case "connect":
          VirtualLab.connect(s,$sb("link-from").value,$sb("link-to").value,$sb("link-kind").value);
          invalidate();paintGraph();return;
        case "rename": {
          const node=find(s,s.selected), name=$sb("rename").value.trim();
          if(!node||!name||name.length>40||/[<>"&]/.test(name)) throw Error("Use a name of 1–40 characters without HTML punctuation.");
          node.name=name;invalidate();return render();
        }
        case "remove":
          VirtualLab.remove(s,s.selected);invalidate();return render();
        case "zoom-in": return changeZoom(s.view.k*1.2);
        case "zoom-out": return changeZoom(s.view.k/1.2);
        case "view": return resetView();
        case "fit": return fit();
        case "preset": if(confirm("Replace the current topology?")) return loadPreset($sb("preset").value); return;
        case "clear": if(confirm("Clear the current topology?")) return loadPreset(s.preset,true); return;
        case "run": return start("send");
        case "step": return start("send",true);
        case "keys": return start("keys");
        case "trust": return start("trust");
        case "replay": return start("",false,true);
        case "pause": return pause();
        case "cancel": return cancel();
        case "reset": return invalidate("Ready for a new run");
        case "primes": {

          const generated=ToyRSA.generate(Number(s.draft.bits));
          s.draft.p=String(generated.p);s.draft.q=String(generated.q);
          const recipient=find(s,s.to);
          if (recipient) recipient.key=null;
          invalidate("Primes generated · check the public exponent");
          $sb("p").value=s.draft.p;$sb("q").value=s.draft.q;
          return;
        }
        case "hint": s.challenge.hint=!s.challenge.hint;return challengePanel();
        case "retry": return openChallenge(s.challenge.id);
        case "answer":
          s.challenge.done=button.dataset.value===String(s.challenge.prompt.encrypted);
          if (s.challenge.done) completed.add(s.challenge.id);
          s.challenge.feedback=s.challenge.done?"Correct. Eve saw ciphertext during the encrypted run.":"Compare Eve’s two observations in the recorded runs.";
          return challengePanel();
        case "concept":
          navigate("entry");$("note-query").value=button.dataset.query;findNotes(button.dataset.query);return;
      }
    } catch (ex) {error(ex.message);}
  }
  $sb("trust").innerHTML=Object.entries(trustCases).map(([id,c])=>'<option value="'+id+'">'+c.label+'</option>').join("");
  $sb("palette").innerHTML=Object.entries(types).map(([key,t])=>'<button class="ghost" draggable="true" data-add="'+key+'" title="'+t.purpose+'">'+htmlIcon(t.icon)+'<span>'+(key==="CA"?"Certificate Authority":key)+'</span><span aria-hidden="true">+</span></button>').join("");
  $sb("palette").addEventListener("dragstart",event=>{
    const b=event.target.closest("[data-add]");
    if (b) event.dataTransfer.setData("text/plain",b.dataset.add);
  });
  $("sandbox").addEventListener("click",event=>{
    const b=event.target.closest("button");
    if (!b) return;
    if (b.dataset.add) return addNode(b.dataset.add);
    if (b.dataset.select) return syncSelection(b.dataset.select);
    if (b.dataset.sb) return onAction(b.dataset.sb,b);
    if (b.dataset.log!==undefined) {
      eventDetail=s.events[Number(b.dataset.log)];
      s.selected=eventDetail.edge??eventDetail.node??"";
      positionGraph();renderInspector();
    }
  });
  $("sandbox").addEventListener("input",event=>{
    const field=event.target.id?.replace("sb-","");
    if(field==="log-filter") return renderRecord();
    if (field==="from"||field==="to") {
      s[field]=event.target.value;invalidate();return;
    }
    if (!draftFields.includes(field)) return;
    const next=field==="require"?event.target.checked:event.target.value;
    if (s.draft[field]===next) return;
    s.draft[field]=next;
    if (["p","q","e"].includes(field)&&find(s,s.to)) find(s,s.to).key=null;
    if (field!=="bits") invalidate();
  });
  $("challenges").addEventListener("click",event=>{
    const b=event.target.closest("[data-start]");
    if (b) openChallenge(b.dataset.start);
  });
  function exitChallenge() {if (priorFree) {const previous=priorFree;priorFree=null;replace(previous);}}
  function resume() {
    if (state.screen==="sandbox") render();
    if (state.screen==="challenges") showChallenges();
  }
  return {resume,beforeNavigate,fromLesson,exitChallenge,model:()=>s,replace,loadPreset,completed};
})();


// Unified controllers share the original ToyRSA and VirtualLab engines.
window.Unified = (() => {
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const copy=v=>JSON.parse(JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x));
const workspace=[['home','Dashboard','▦'],['lab','Learning Paths','▤'],['studio','Experiment Studio','◫'],['playground','Security Playground','◇'],['sandbox','Sandbox','⌘'],['challenges','Challenges','✓'],['notebook','Experiment Notebook','▧']];
const modules=[['lab','RSA','∑'],['pki','PKI and certificate trust','◎']];
const resources=[['glossary','Glossary','A'],['documentation','Documentation','?'],['hardware','Hardware Devices (Planned)','H'],['settings','Settings','⚙']];
const routes=[...workspace,...modules,...resources];
const standard={p:'61',q:'53',e:'17',message:'65',bits:'6'};
const stages=['Select primes','Modulus and totient','Public exponent','Private exponent','Publish public key','Encrypt message','Transmit ciphertext','Decrypt at Bob','Verify certificate trust'];
const scenarios=[['normal','Normal RSA exchange','Valid parameters','Confidentiality','Recover the message.'],['equal','Equal primes','Set q equal to p','Key validity','Reject repeated primes.'],['exponent','Non-coprime public exponent','Use e = 2','Key validity','Reject non-coprime exponent.'],['range','Message outside range','Set m = n','Input validity','Reject the message.'],['observer','Passive Eve observation','Eve observes ciphertext','Confidentiality','Eve sees ciphertext; plaintext recovery is not demonstrated.'],['tamper','Modified ciphertext','Increment transmitted ciphertext modulo n','Integrity','Bob decrypts a changed value. Textbook RSA provides no independent integrity check.'],['substituted','Substituted public key','Alice encrypts with an alternative educational RSA public key','Authentication','The presented key differs from the certified key.'],['expired','Expired certificate','Validity ends before classroom date','Certificate trust','Reject expired record.'],['untrusted','Untrusted certificate issuer','Use an issuer outside the configured root','Certificate trust','Reject issuer.'],['edited','Modified signed certificate','Edit after signing','Integrity and trust','Reject invalid signature.']];
const info=id=>scenarios.find(s=>s[0]===id)||scenarios[0];
const presets=[['Standard RSA','Reference calculation',standard,'normal','studio'],['Small prime RSA','Small modulus',{p:'5',q:'11',e:'3',message:'7',bits:'4'},'normal','studio'],['Alternative valid key','Second key',{p:'47',q:'59',e:'17',message:'65',bits:'6'},'normal','studio'],['Invalid prime input','Composite p',{...standard,p:'60'},'normal','studio'],...scenarios.slice(1).map(([id,title,desc])=>[title,desc,standard,id,'playground']),['Trusted certificate chain','Verify local signature',standard,'normal','pki'],['Direct Alice–Bob communication','Direct data link',standard,'direct','sandbox'],['Relay-based communication','Forward via relay',standard,'exchange','sandbox'],['Communication with an observer','Observe ciphertext',standard,'observe','sandbox']];
const glossary=[['Plaintext','Original message before encryption.',9],['Ciphertext','Transformed message produced by encryption.',10],['Prime numbers','Integers greater than one with exactly two positive divisors.',2],['Coprimality','Two integers have greatest common divisor one.',5],['Modulus','Divisor used in modular arithmetic.',3],['Euler’s totient','Number of residues coprime to n.',4],['Modular inverse','An integer whose product with another leaves remainder one modulo the modulus.',6],['Public key','Shareable key used to encrypt for the recipient.',7],['Private key','Secret key used to decrypt.',7],['Encryption','Transform plaintext using an encryption key.',9],['Decryption','Recover plaintext with the appropriate key.',11],['Hash functions','Map data into a fixed-size digest.',null],['Digital signatures','Detect changes to signed data and associate it with a signing key.',13],['Certificate authorities','Issuers that sign an identity-to-key binding.',12],['Trust chains','Validated issuer relationships leading to a trusted anchor.',13],['Confidentiality','Protection from unauthorized disclosure.',9],['Integrity','Detection of unauthorized changes.',11],['Authentication','Establishing identity associated with a party or key.',13],['Euclidean algorithm','Repeated division with remainders to find a greatest common divisor.',5],['Extended Euclidean algorithm','Computes coefficients expressing the greatest common divisor.',6],['Modular exponentiation','Raising to a power with reduction modulo a divisor.',9]];
const storageKey=(options&&options.storageKey)||'cipherlab-wise-unified-v1';let saved={},storageNote='Local storage available.';try{const raw=localStorage.getItem(storageKey);if(raw){saved=JSON.parse(raw);if(saved.version!==1)throw Error('Unsupported version');}}catch(e){saved={};storageNote='Local persistence unavailable or invalid. Session-only fallback.';}
const sessions={studio:{draft:{...standard},scenario:'normal',step:-1,speed:1,run:null},playground:{draft:{...standard},scenario:'tamper',step:-1,speed:1,run:null}};
let saving=false,eventSequence=0,notebook=[],practical={},timer=0,token=0,originSnapshot=null,teach=false,recent=[],searchItems=[],searchIndex=0,searchFocus;
function cleanDraft(d){if(!d||typeof d!=='object')throw Error('Missing configuration.');const out={};for(const f of ['p','q','e','message']){if(typeof d[f]!=='string'||!/^\d{1,9}$/.test(d[f]))throw Error('Invalid numeric field '+f);out[f]=d[f];}out.bits=String(d.bits||'6');if(!/^[3-8]$/.test(out.bits))throw Error('Invalid bit length.');return out;}
function snapshot(m){return {nodes:m.nodes.map(({id,type,name,x,y})=>({id,type,name,x,y})),edges:m.edges.map(({from,to,kind})=>({from,to,kind})),from:m.from,to:m.to,draft:copy(m.draft),origin:copy(m.origin)};}
function restoreTopology(r){if(!r||!Array.isArray(r.nodes)||!Array.isArray(r.edges)||r.nodes.length>14||r.edges.length>91)throw Error('Invalid topology size.');const draft=cleanDraft(r.draft);if(!['plain','encrypted'].includes(r.draft.mode)||!Object.hasOwn(trustCases,r.draft.trust)||typeof r.draft.require!=='boolean')throw Error('Invalid topology configuration.');const m=VirtualLab.preset('exchange',{...draft,mode:r.draft.mode,trust:r.draft.trust,require:r.draft.require,scenario:r.draft.scenario==="tamper"?"tamper":"normal"});m.nodes=[];m.edges=[];m.serial=1;m.counters={};const ids=new Map();for(const n of r.nodes){if(!n||typeof n.id!=='string'||ids.has(n.id)||!Object.hasOwn(VirtualLab.types,n.type)||typeof n.name!=='string'||n.name.length>60||/[<>"&]/.test(n.name)||!Number.isFinite(n.x)||!Number.isFinite(n.y)||Math.abs(n.x)>1200||Math.abs(n.y)>700)throw Error('Invalid node.');const id=VirtualLab.add(m,n.type,n.x,n.y);VirtualLab.find(m,id).name=n.name;ids.set(n.id,id);}for(const e of r.edges){if(!e||!ids.has(e.from)||!ids.has(e.to))throw Error('Invalid connection reference.');VirtualLab.connect(m,ids.get(e.from),ids.get(e.to),e.kind);}if(r.from&&!ids.has(r.from)||r.to&&!ids.has(r.to))throw Error('Invalid endpoint.');m.from=ids.get(r.from)||'';m.to=ids.get(r.to)||'';if(r.origin&&typeof r.origin.id==='string'&&scenes.some(scene=>scene.id===r.origin.id))m.origin={id:r.origin.id,title:scenes.find(scene=>scene.id===r.origin.id).title,cipher:null};return m;}
function validateRecord(r){if(!r||r.version!==1||!['studio','playground','sandbox'].includes(r.type)||typeof r.id!=='string'||r.id.length>100||typeof r.title!=='string'||r.title.length>120||typeof r.notes!=='string'||r.notes.length>8000||typeof r.created!=='string'||!Number.isFinite(Date.parse(r.created))||!scenarios.some(s=>s[0]===r.scenario))throw Error('Invalid notebook record.');const draft=cleanDraft(r.draft),topology=r.type==='sandbox'?snapshot(restoreTopology(r.topology)):null;let result,trace;try{const run=r.type==='sandbox'?VirtualLab.virtual.prepare(restoreTopology(topology),'send'):calculate(draft,r.scenario);result=copy(run.result||{...run.data,error:run.error,trust:run.trust});trace=copy(run.events).slice(0,100);}catch(e){result={error:e.message};trace=[];}return {version:1,id:r.id,title:r.title,created:r.created,type:r.type,draft,scenario:r.scenario,topology,notes:r.notes,expected:info(r.scenario)[4],actual:result,trace,mathematicalObservations:result,securityObservations:info(r.scenario)[3],recordedTrust:["Trusted","Rejected","Unavailable"].includes(r.recordedTrust)?r.recordedTrust:null};}
try{if(Array.isArray(saved.notebook)&&saved.notebook.length<=100)notebook=saved.notebook.map(validateRecord);for(const route of ['studio','playground'])if(saved[route]){sessions[route].draft=cleanDraft(saved[route].draft);sessions[route].scenario=info(saved[route].scenario)[0];}if(saved.lesson){const l=saved.lesson;state.draft={...cleanDraft(l.draft),case:Object.hasOwn(trustCases,l.draft.case)?l.draft.case:'trusted'};state.index=Math.max(0,Math.min(15,Number(l.index)||0));state.furthest=state.index;for(const scene of scenes)if(Array.isArray(l.done)&&l.done.includes(scene.id)){if(scene.action)operations[scene.id](state.data);state.done.add(scene.id);}state.answers=new Set((l.answers||[]).filter(i=>Number.isInteger(i)&&i>=0&&i<questions.length));}if(saved.topology)Sandbox.replace(restoreTopology(saved.topology));if(saved.originSnapshot)originSnapshot=snapshot(restoreTopology(saved.originSnapshot));if(Array.isArray(saved.recent))recent=saved.recent.filter(id=>routes.some(r=>r[0]===id)).slice(0,4);for(const id of saved.challenges||[])if(VirtualLab.challenges.some(c=>c.id===id))Sandbox.completed.add(id);if(saved.practical&&typeof saved.practical==='object')practical=saved.practical;}catch(e){storageNote='Some saved data could not be restored.';}
const incoming=options?.transfer;
if(incoming&&!options.transferApplied){
  const {p,q,e,m}=incoming.draft;
  const draft={p,q,e,message:m,bits:String(incoming.bits)};
  if(incoming.destination==='studio'){
    Object.assign(sessions.studio,{draft,scenario:'normal',run:null,step:-1});
  }else{
    const previous=snapshot(Sandbox.model());
    const scene=scenes.find(candidate=>candidate.id===incoming.scene);
    const currentGraph=saved.topology
      ? restoreTopology({...previous,draft:{...previous.draft,...draft}})
      : VirtualLab.preset(['authority','trust'].includes(incoming.scene)?'certificate':'exchange',draft);
    if(scene)currentGraph.origin={id:scene.id,title:scene.title,cipher:null};
    Sandbox.replace(currentGraph);
    originSnapshot=scene?snapshot(currentGraph):null;
  }
}
document.body.dataset.theme=saved.theme==='dark'?'dark':'light';document.body.classList.toggle('compact',saved.compact===true);
function persist(){try{localStorage.setItem(storageKey,JSON.stringify({version:1,theme:document.body.dataset.theme,compact:document.body.classList.contains('compact'),lesson:{draft:state.draft,index:state.index,done:[...state.done],answers:[...state.answers]},studio:{draft:sessions.studio.draft,scenario:sessions.studio.scenario},playground:{draft:sessions.playground.draft,scenario:sessions.playground.scenario},topology:snapshot(Sandbox.model()),originSnapshot,recent,notebook,practical,challenges:[...Sandbox.completed]}));}catch(e){storageNote='Local storage unavailable or full. Session-only state.';}$('u-storage-status').textContent=storageNote;}
function progress(){if(options&&typeof options.onProgress==='function'){options.onProgress([...state.done]);}if(state.answers.size===questions.length)state.done.add("assessment");if(state.index===15&&state.done.has("assessment")&&scenes.slice(0,14).every(s=>state.done.has(s.id)))state.done.add("summary");const count=options?.learning?.reviewed;$('nav-progress').innerHTML=count==null?'Saved progress unavailable':`<strong>${count} / 16 scenes reviewed</strong><progress class="u-progress" aria-label="Learning progress" max="16" value="${count}"></progress>`;persist();}
const group=(name,items,extra='')=>`<details open><summary>${name}</summary><div>${items.map(([id,label,glyph])=>`<button data-view="${id}" title="${label}"><span class="nav-icon" aria-hidden="true">${glyph}</span><span class="nav-label">${label}</span></button>`).join('')}${extra}</div></details>`;
const cryptoSubnode=`<div class="nav-subnode"><details open><summary class="nav-sub-summary">Cryptography</summary><div class="nav-sub-items">${modules.map(([id,label,glyph])=>`<button data-view="${id}" title="${label}"><span class="nav-icon" aria-hidden="true">${glyph}</span><span class="nav-label">${label}</span></button>`).join('')}<details><summary class="nav-sub-summary">Planned modules</summary>${['AES','Hashing','Digital signatures','ECC','Post-quantum cryptography'].map(n=>`<p class="nav-planned">${n} · Planned</p>`).join('')}</details></div></details></div>`;
const workspaceHtml=`<details open><summary>Workspace</summary><div>${workspace.map(([id,label,glyph])=>id==='lab'?`<details open class="nav-lp"><summary class="nav-lp-summary" title="${label}"><span class="nav-icon" aria-hidden="true">${glyph}</span><span class="nav-label">${label}</span></summary>${cryptoSubnode}</details>`:`<button data-view="${id}" title="${label}"><span class="nav-icon" aria-hidden="true">${glyph}</span><span class="nav-label">${label}</span></button>`).join('')}</div></details>`;
$('u-nav-groups').innerHTML=workspaceHtml+group('Resources',resources);
function calculate(draft,scenario='normal'){const d={...draft},events=[],data={};const runId="studio-"+Date.now().toString(36)+"-"+(++eventSequence);let stage=0,error='',trust='Not checked';const emit=(operation,explanation,status='ok',source='Local computation',destination='')=>events.push({version:1,runId,id:runId+"-"+(events.length+1),sequence:events.length+1,stage,operation,source,destination,status,explanation});try{if(scenario==='equal')d.q=d.p;if(scenario==='exponent')d.e='2';Object.assign(data,ToyRSA.primes(d.p,d.q));emit('Prime validation',`p = ${data.p}; q = ${data.q}`);stage=1;data.n=data.p*data.q;data.phi=ToyRSA.totient(data.p,data.q);emit('Modulus and totient',`n = ${data.n}; φ(n) = ${data.phi}`);stage=2;data.e=ToyRSA.exponent(d.e,data.phi);emit('Public exponent',`gcd(${data.e}, ${data.phi}) = 1`);stage=3;data.d=ToyRSA.inverse(data.e,data.phi);data.key=ToyRSA.makeKey(d.p,d.q,d.e);emit('Private exponent','Derived locally in Bob’s mathematical inspector.');stage=4;const presented=scenario==='substituted'?(data.key.n===2773n?ToyRSA.makeKey("61","53","17"):ToyRSA.makeKey("47","59","17")):data.key;data.presented=presented;emit('Public key published',`(${presented.e}, ${presented.n})`,'ok','Bob','Alice');stage=5;if(scenario==='range')d.message=String(data.n);Object.assign(data,ToyRSA.encrypt(d.message,presented));emit('Encryption',`${data.message}^${presented.e} mod ${presented.n} = ${data.cipher}`,'ok','Alice');stage=6;data.received=scenario==='tamper'?(data.cipher+1n)%data.n:data.cipher;emit('Transmission',`Ciphertext ${data.received}`,scenario==='tamper'?'changed':'ok','Alice','Bob');if(scenario==='observer')emit('Observation',`Eve sees ciphertext ${data.received}`,'ok','Channel','Eve');stage=7;data.recovered=ToyRSA.decrypt(data.received,data.key);data.verified=data.message===data.recovered;emit('Decryption',`Recovered ${data.recovered}; instructor comparison: ${data.verified?'match':'mismatch'}`,data.verified?'ok':'changed','Bob');stage=8;trust='Verification pending';emit('Certificate verification','Local ECDSA verification pending.','pending','CA','Alice');}catch(e){error=e.message;emit('Validation',error,'error');}return {runId,data,events,stage,error,trust,scenario,draft:d};}
const adapter={virtual:{available:true,calculate,prepare:VirtualLab.virtual.prepare},physical:VirtualLab.physical};
let authorities;
async function verifyChain(draft,scenario,date='2026-12-18'){let rsa;try{rsa=ToyRSA.makeKey(draft.p,draft.q,draft.e);}catch(e){return{status:'Rejected',checks:{RSA:false},reason:e.message};}if(!globalThis.crypto?.subtle)return{status:'Unavailable',checks:{RSA:true},reason:'Web Crypto unavailable.'};if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date)))return{status:'Rejected',checks:{Date:false},reason:'Choose a valid classroom date.'};try{const sub=crypto.subtle,algo={name:'ECDSA',namedCurve:'P-256'},signAlgo={name:'ECDSA',hash:'SHA-256'},gen=()=>sub.generateKey(algo,false,['sign','verify']);authorities ||= Promise.all([gen(),gen(),gen()]);const [root,intermediate,other]=await authorities;const pub=async k=>Array.from(new Uint8Array(await sub.exportKey('raw',k))).map(b=>b.toString(16).padStart(2,'0')).join('');const rp=await pub(root.publicKey),ip=await pub(intermediate.publicKey);const bytes=r=>new TextEncoder().encode(JSON.stringify(Object.keys(r).sort().map(k=>[k,r[k]])));const sign=(r,k)=>sub.sign(signAlgo,k.privateKey,bytes(r)),verify=(r,s,k)=>sub.verify(signAlgo,k.publicKey,s,bytes(r));const anchor={subject:'CipherLab root',issuer:'CipherLab root',key:rp,start:'2025-01-01',end:'2035-12-31'},ca={subject:'Campus CA',issuer:anchor.subject,key:ip,start:'2025-01-01',end:'2035-12-31'},key=`${rsa.e},${rsa.n}`,leaf={subject:'bob.lab',issuer:scenario==='untrusted'?'Other issuer':ca.subject,key,start:scenario==='future'?'2030-01-01':'2025-01-01',end:scenario==='expired'?'2025-12-31':'2030-12-31',serial:'B-01'};const [a,b,c]=await Promise.all([sign(anchor,root),sign(ca,root),sign(leaf,scenario==='untrusted'?other:intermediate)]);if(scenario==='edited')leaf.serial='B-99';const presented=scenario==='substituted'?(rsa.n===2773n?"17,3233":"17,2773"):key;const checks={RSA:true,'Root anchor':anchor.key===rp&&anchor.issuer===anchor.subject&&await verify(anchor,a,root),'Intermediate signature':await verify(ca,b,root),'Issuer relationships':ca.issuer===anchor.subject&&leaf.issuer===ca.subject&&ca.key===ip,'Leaf signature':await verify(leaf,c,intermediate),'Validity periods':[anchor,ca,leaf].every(r=>r.start<=date&&date<=r.end),'Identity binding':leaf.subject==='bob.lab','Public key binding':leaf.key===presented};return{status:Object.values(checks).every(Boolean)?'Trusted':'Rejected',checks,record:leaf,rootPublic:rp,intermediatePublic:ip,date};}catch(e){authorities=null;return{status:'Unavailable',checks:{RSA:true},reason:e.message};}}
const current=()=>sessions[state.screen];function stop(){clearTimeout(timer);timer=0;const s=current();if(s){s.playing=false;if($('u-run-status')?.dataset.executionState==='running'&&s.step<8)$('u-run-status').dataset.executionState='paused';}}function leave(){stop();token++;persist();if(current())$(state.screen+"-work").replaceChildren();}
const rows=[['p','Prime p',0],['q','Prime q',0],['primeBits','Prime bit lengths',0],['n','Modulus n',1],['modulusBits','Modulus bit length',1],['phi','Totient φ(n)',1],['e','Public exponent',2],['d','Private exponent (instructor)',3],['presentedKey','Presented public key',4],['message','Original message',5],['cipher','Generated ciphertext',5],['received','Transmitted ciphertext',6],['recovered','Recovered message',7],['trust','Certificate status',8]];
function val(run,f,stage,step){if(step<stage||!run)return undefined;const d=run.data;if(f==='trust')return run.trust;if(f==='primeBits')return d.p&&d.q?`${ToyRSA.bits(d.p)} / ${ToyRSA.bits(d.q)}`:undefined;if(f==='modulusBits')return d.n?ToyRSA.bits(d.n):undefined;if(f==='presentedKey')return d.presented?`(${d.presented.e}, ${d.presented.n})`:undefined;return d[f];}
function resultTable(run,step,other){return `<dl>${rows.map(([f,label,stage])=>{const a=val(run,f,stage,step),b=val(other,f,stage,step);return `<dt>${label}</dt><dd class="${other&&step>=stage&&String(a)!==String(b)?'changed':''}">${esc(a??'—')}</dd>`;}).join('')}</dl>`;}
function diagramView(run,step){const m=val(run,'message',5,step),c=val(run,'received',6,step)??val(run,'cipher',5,step),r=val(run,'recovered',7,step);return `<div class="u-diagram" aria-label="Communication ${esc(stages[step]||'ready')}"><div class="u-node"><span>Alice</span><strong>${esc(m??'?')}</strong><span>Plaintext</span></div><div class="u-packet ${step===6?"packet-moving":""}"><span>${step>=6?'→':'· · ·'}</span><p style="color:inherit">${esc(c??'Awaiting ciphertext')}</p><span>${esc(stages[step]||'Ready')}</span></div><div class="u-node"><span>Bob</span><strong>${esc(r??'?')}</strong><span>Recovered</span></div></div>`;}
function trace(run,step){const d=run?.data;if(!d?.e||step<2)return 'Validate the public exponent to inspect the trace.';const lines=ToyRSA.euclid(d.e,d.phi).trace.map(t=>`${t.a} = ${t.quotient} × ${t.b} + ${t.remainder}`);if(step>=3&&d.d)lines.push(`${d.e} × ${d.d} mod ${d.phi} = ${(d.e*d.d)%d.phi}`);if(step>=5&&d.message!==undefined){const work=[];ToyRSA.power(d.message,d.presented.e,d.presented.n,work);lines.push('Encryption repeated squaring',...work.map(t=>`Exponent ${t.exponent}; factor ${t.factor}; accumulator ${t.value}`));}if(step>=7&&d.received!==undefined){const work=[];ToyRSA.power(d.received,d.d,d.n,work);lines.push('Decryption (instructor)',...work.map(t=>`Exponent ${t.exponent}; factor ${t.factor}; accumulator ${t.value}`));}return lines.join('\n');}
function fields(session){return `<div class="u-fields">${[['p','Prime p'],['q','Prime q'],['e','Public exponent e'],['message','Plaintext m']].map(([f,label])=>`<label class="u-field">${label}<input data-param="${f}" inputmode="numeric" maxlength="9" value="${esc(session.draft[f])}"></label>`).join('')}<label class="u-field">Prime bit length<select data-param="bits">${[3,4,5,6,7,8].map(n=>`<option ${String(n)===session.draft.bits?'selected':''}>${n}</option>`).join('')}</select></label><button data-u="generate">New primes</button></div>`;}
function presetList(){return `<label class="u-field">Find a preset<input type="search" id="u-preset-filter"></label><div class="u-list">${presets.map(([title,description,,,target],i)=>`<article data-preset-item><h3>${esc(title)}</h3><p>${esc(description)} · ${esc(target)}</p><button data-preset="${i}">Load</button></article>`).join('')}</div>`;}
function renderWorkspace(){const route=state.screen,s=current();if(!s)return;const p=route==='playground',a=info(s.scenario);$(route+'-work').innerHTML=`<div class="u-grid"><div class="u-stack"><div class="u-panel u-stack"><div class="u-controls"><button class="primary" data-u="run">Run experiment</button><button data-u="back">Previous</button><button data-u="step">Step</button><button data-u="play">Play</button><button data-u="pause">Pause</button><button data-u="replay">Replay</button><button data-u="reset-run">Reset</button><label class="u-field">Speed<select id="u-speed">${[.5,1,2].map(n=>`<option value="${n}" ${s.speed===n?'selected':''}>${n}×</option>`).join('')}</select></label></div><div id="u-timeline" class="u-timeline"></div><p id="u-run-status" role="status"></p>${p?'<p id="u-divergence" class="u-divergence" role="status"></p>':''}<div id="u-visual"></div></div>${p?`<section class="u-panel"><h2>${esc(a[1])}</h2><p><strong>Change:</strong> ${esc(a[2])}</p><p><strong>Property:</strong> ${esc(a[3])}</p><p><strong>Expected:</strong> ${esc(a[4])}</p></section>`:''}<section class="u-panel"><h2>Execution console</h2><div class="u-controls"><label class="u-field">Filter events<input type="search" id="u-event-search"></label><label class="u-field">Node<select id="u-event-node"><option value="">Any</option><option>Alice</option><option>Bob</option><option>Eve</option><option>CA</option></select></label><label class="u-field">Status<select id="u-event-status"><option value="">Any</option><option>ok</option><option>changed</option><option>error</option><option>pending</option></select></label><button data-u="clear-log">Clear log</button></div><div class="u-eventlog" id="u-events"></div></section></div><aside class="u-stack"><section class="u-panel u-stack"><h2>Parameters</h2>${fields(s)}${p?`<label class="u-field">Scenario<select id="u-scenario">${scenarios.map(([id,name])=>`<option value="${id}" ${id===s.scenario?'selected':''}>${esc(name)}</option>`).join('')}</select></label>`:''}<p class="u-muted">Textbook RSA · individual primes 3–8 bits when generated. Trust date: 18 Dec 2026.</p></section><section class="u-panel"><h2>Mathematical inspector</h2><div id="u-results"></div><details><summary>Euclidean, inverse and exponentiation trace</summary><pre id="u-trace" class="u-report"></pre></details></section><details class="u-panel"><summary>Experiment presets</summary>${presetList()}</details></aside></div>`;renderStage();}
function renderEvents(){const s=current();if(!s||!$('u-events'))return;const q=$('u-event-search').value.toLowerCase(),status=$('u-event-status').value,node=$('u-event-node').value;const events=(s.run?.events||[]).filter(e=>e.stage<=s.step&&e.sequence>(s.clearAt||0)&&(!status||e.status===status)&&(!node||e.source===node||e.destination===node)&&JSON.stringify(e).toLowerCase().includes(q));$('u-events').innerHTML=events.map(e=>`<details><summary>${e.sequence}. ${esc(e.operation)} · ${esc(e.status)}</summary><p>${esc(e.source)} ${e.destination?'→ '+esc(e.destination):''}</p><p>${esc(e.explanation)}</p><button data-jump="${e.stage}">Jump to stage</button></details>`).join('')||'<p>No events at this stage.</p>';}
function renderStage(){const s=current();if(!s||!$('u-visual'))return;const {step,run,baseline}=s,p=state.screen==='playground';$('u-timeline').innerHTML=stages.map((name,i)=>`<button data-jump="${i}" title="${name}" aria-label="Stage ${i+1}: ${name}" ${step===i?'aria-current="step"':''}>${i+1}</button>`).join('');$('u-visual').innerHTML=p?`<div class="u-compare"><div><h3>Baseline</h3>${diagramView(baseline,step)}${resultTable(baseline,step,run)}</div><div><h3>${esc(info(s.scenario)[1])}</h3>${diagramView(run,step)}${resultTable(run,step,baseline)}</div></div>`:diagramView(run,step);$('u-results').innerHTML=resultTable(run,step);$('u-trace').textContent=trace(run,step);$('u-run-status').textContent=step<0?'Configure parameters and run, or step through the experiment.':`${step+1}/9 · ${stages[step]}${run?.error&&step>=run.stage?' · '+run.error:''}${step===8?' · '+run?.trust:''}`;const status=$('u-run-status');status.dataset.executionState=!run?'idle':step<0?'ready':run.error&&step>=run.stage?'invalid':step===8?run.trust==='Verification pending'?'running':run.trust==='Rejected'||run.trust==='Unavailable'?'failed':'completed':s.playing?'running':'paused';status.dataset.runId=run?.runId??'';if(p){const first=rows.find(([key,,stage])=>stage<=step&&String(val(baseline,key,stage,step))!==String(val(run,key,stage,step)));$('u-divergence').textContent=run?.error&&step>=run.stage?`First divergence: ${stages[run.stage]} · ${run.error}`:run?.scenario==='observer'&&step>=6?'First divergence: Eve receives the visible ciphertext at transmission.':first?`First divergent result: ${first[1]}. ${info(s.scenario)[4]}`:run?.error&&step>=run.stage?`First divergence: ${stages[run.stage]} · ${run.error}`:step<0?'Run to inspect actual outcomes.':info(s.scenario)[4];}renderEvents();}
function prepare(s){s.run=calculate(s.draft,s.scenario);s.baseline=calculate(s.draft,'normal');s.clearAt=0;}
async function verifyRun(s,generation){const run=s.run;if(run.error||run.trust!=='Verification pending')return;const [modified,normal]=await Promise.all([verifyChain(s.draft,s.scenario),verifyChain(s.draft,'normal')]);if(generation!==token||s.run!==run)return;run.trust=modified.status;s.baseline.trust=normal.status;const e=run.events.at(-1);e.status=modified.status==='Trusted'?'ok':modified.status==='Unavailable'?'pending':'error';e.explanation=modified.reason||Object.entries(modified.checks).map(([k,v])=>`${k}: ${v?'pass':'fail'}`).join(' · ');renderStage();}
function jump(index){const s=current();if(!s)return;if(!s.run)prepare(s);s.step=Math.max(-1,Math.min(state.screen==='studio'&&s.run.error?s.run.stage:8,index));renderStage();if(s.step===8)verifyRun(s,token);}
function play(replay=false){stop();const s=current();if(!s)return;if(replay||!s.run){prepare(s);s.step=-1;token++;}if(s.step>=8)s.step=-1;s.playing=true;const tick=()=>{if(current()!==s)return;jump(s.step+1);if(s.step<8&&!(state.screen==='studio'&&s.run.error&&s.step>=s.run.stage))timer=setTimeout(tick,1000/s.speed);else {timer=0;s.playing=false;}};tick();}
function invalidateRun(s){stop();token++;s.run=null;s.baseline=null;s.step=-1;renderStage();$('u-run-status').textContent='Parameters changed. Recalculate dependent results.';persist();}
function loadPreset(i){const [, ,draft,scenario,target]=presets[i];if(target==='sandbox'){if(!confirm('Replace the current Sandbox topology?'))return;const m=VirtualLab.preset(scenario==='direct'?'exchange':scenario,{...draft});if(scenario==='observe')m.draft.mode='encrypted';if(scenario==='direct'){VirtualLab.remove(m,m.nodes.find(n=>n.type==='Relay').id);VirtualLab.connect(m,m.from,m.to,'two');}Sandbox.replace(m);navigate('sandbox');}else if(target==='pki')navigate('pki');else{Object.assign(sessions[target],{draft:{...draft},scenario,run:null,step:-1});navigate(target);}persist();}
function dashboard(){const converter=document.querySelector('#entry .converter');$('home').innerHTML=`<div class="u-dashboard"><div><h1 id="home-title" tabindex="-1">Learn cryptography by doing.</h1><p>Generate RSA keys, exchange encrypted messages, and investigate security failures in a virtual lab.</p><p id="u-resume-title"></p><div class="u-controls"><button class="primary" data-view="lab" id="open-lab">Continue Learning</button><button data-view="studio">Open Experiment Studio</button><button data-view="sandbox">Open Sandbox</button></div></div><div id="u-preview-slot"></div></div><div class="u-grid"><section class="u-panel u-stack"><h2>Recommended experiments</h2>${[['studio','Standard RSA','Generate a key pair and recover a message.'],['playground','Modified transmission','Compare original and altered ciphertext.'],['sandbox','Relay communication','Build a network route and observe packet flow.']].map(([r,n,d])=>`<article class="u-card"><h3>${n}</h3><p>${d}</p><button data-preset="${presets.findIndex(p=>p[4]===r&&p[3]===({studio:'normal',playground:'tamper',sandbox:'exchange'})[r])}">Load experiment</button></article>`).join('')}</section><aside class="u-stack"><section class="u-panel"><h2>Learning progress</h2><p id="u-dash-progress"></p><progress class="u-progress" id="u-dash-bar" aria-label="Reviewed scenes" max="16"></progress><p>Reviewed scenes record learning activity. Assessment scores record knowledge checks separately.</p></section><section class="u-panel" id="u-recent" hidden><h2>Recently opened</h2><div id="u-recent-list" class="u-stack"></div></section><section class="u-panel"><h2>Execution availability</h2><p>Virtual execution available. Physical integration pending device specifications.</p><button data-view="hardware">Hardware Devices (Planned)</button></section></aside></div>`;$('u-preview-slot').append(converter);}
function report(r){let result,events;try{if(r.type==='sandbox'){const run=VirtualLab.virtual.prepare(restoreTopology(r.topology),'send');result=copy(run.result);events=run.events;}else{const run=calculate(r.draft,r.scenario);result=copy(run.data);result.error=run.error;events=run.events;}}catch(e){result={error:e.message};events=[];}const key=result.key||result;const message=result.message??result.input,cipher=result.cipher??result.originalPayload,received=result.received??result.payload;const derivation=key.n?`n = ${key.p} × ${key.q} = ${key.n}\nφ(n) = (${key.p} − 1) × (${key.q} − 1) = ${key.phi}\ne = ${key.e}; d = ${key.d} (instructor inspection)`: 'Key derivation unavailable.';return `Objective: ${r.title}\nCreated: ${r.created}\nScenario: ${info(r.scenario)[1]}\nExpected: ${info(r.scenario)[4]}\n\nConfiguration\np=${r.draft.p}, q=${r.draft.q}, e=${r.draft.e}, m=${r.draft.message}\n${derivation}\n\nCalculated results\nOriginal message: ${message??'—'}\nGenerated ciphertext: ${cipher??'—'}\nTransmitted payload: ${received??'—'}\nRecovered message: ${result.recovered??'—'}\n${result.error||''}\nRecorded certificate status (recalculate on restore): ${r.recordedTrust??r.actual?.trust??(result.cert?(result.cert.passed?'Illustrative trusted':'Illustrative rejected'):'Not verified in this report')}\n\nExecution observations\n${events.map(e=>`${e.sequence}. ${e.operation==='Certificate verification'&&r.recordedTrust?'Recorded classroom verification: '+r.recordedTrust:e.explanation||e.text}`).join('\n')}\n\nSecurity interpretation\n${info(r.scenario)[4]} Textbook RSA provides no standalone integrity or sender authentication.\n\nStudent notes\n${r.notes}`;}
async function saveExperiment(){if(saving)return;saving=true;const type=state.screen,m=type==='sandbox'?Sandbox.model():null,s=current();try{if(notebook.length>=100)throw Error('Notebook limit reached.');const r=validateRecord({version:1,id:globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2),created:new Date().toISOString(),title:m?'Sandbox experiment':info(s.scenario)[1],type,draft:cleanDraft(m?m.draft:s.draft),scenario:m?(m.draft.scenario||'normal'):s.scenario,topology:m?snapshot(m):null,notes:''});if(!m&&!r.actual.error){const verification=await verifyChain(r.draft,r.scenario);r.actual.trust=verification.status;r.actual.trustChecks=verification.checks;r.recordedTrust=verification.status;if(r.trace.length)r.trace.at(-1).explanation=verification.reason||JSON.stringify(verification.checks);}notebook.unshift(r);persist();if(state.screen===type)navigate('notebook');}catch(e){alert(e.message);}finally{saving=false;}}
function renderBook(){const q=$('u-book-search').value.toLowerCase();$('u-book-list').innerHTML=notebook.filter(r=>`${r.title} ${r.notes} ${r.type}`.toLowerCase().includes(q)).map(r=>`<article class="u-panel"><label class="u-field">Title<input data-record-title="${esc(r.id)}" maxlength="120" value="${esc(r.title)}"></label><p>${esc(r.type)} · ${esc(r.created.slice(0,10))}</p><label class="u-field">Personal notes<textarea data-record-notes="${esc(r.id)}" maxlength="8000" rows="3">${esc(r.notes)}</textarea></label><div class="u-controls no-print"><button data-restore="${esc(r.id)}">Restore</button><button data-delete="${esc(r.id)}">Delete</button><button data-print="${esc(r.id)}">Print report</button></div><details><summary>Calculated report</summary><pre class="u-report">${esc(report(r))}</pre></details></article>`).join('')||'<p>No matching records. Save an experiment from Studio, Playground or Sandbox.</p>';}
function restoreRecord(id){const r=notebook.find(r=>r.id===id);if(!r)return;try{if(r.type==='sandbox'){if(!confirm('Replace the current Sandbox topology?'))return;Sandbox.replace(restoreTopology(r.topology));navigate('sandbox');}else{Object.assign(sessions[r.type],{draft:{...r.draft},scenario:r.scenario,run:null,step:-1});navigate(r.type);jump(8);}persist();}catch(e){$('u-book-status').textContent=e.message;}}
function renderGlossary(){const q=$('u-gloss-search').value.toLowerCase();$('u-gloss-list').innerHTML=glossary.filter(g=>`${g[0]} ${g[1]}`.toLowerCase().includes(q)).map(([name,desc,lesson])=>`<article><h3>${esc(name)}</h3><p>${esc(desc)}</p>${lesson===null?'':`<button data-view="lab" data-lesson="${lesson}">Open related lesson</button>`}</article>`).join('');}
const challenges=[['keys','Construct a valid RSA key pair','For p=61, q=53, e=17, calculate d.','Use the modular inverse of e modulo the totient.',()=>ToyRSA.makeKey('61','53','17').d],['recover','Recover an encrypted message','Decrypt 2790 for p=61,q=53,e=17.','Derive d and use modular exponentiation.',()=>ToyRSA.decrypt(2790n,ToyRSA.makeKey('61','53','17'))],['trust','Diagnose a certificate trust failure','Certificate expires 2025-12-31. At 2026-12-18 enter expired, trusted or mismatch.','Compare the dates.',()=> 'expired'],['modified','Predict modified transmission','Ciphertext 2790 becomes 2791. Predict Bob’s recovered message.','Apply Bob’s private exponent to 2791.',()=>ToyRSA.decrypt(2791n,ToyRSA.makeKey('61','53','17'))]];
function renderChallenges(){$('u-practical').innerHTML=challenges.map(([id,title,desc])=>{const s=practical[id]||{};return `<article class="u-panel"><h3>${title}</h3><p>${desc}</p><label class="u-field">Your answer<input id="answer-${id}" maxlength="30"></label><div class="u-controls"><button data-check="${id}">Check answer</button><button data-hint="${id}">Hint</button><button data-solution="${id}">Show solution</button></div><p id="feedback-${id}" role="status">${s.done?'Completed. ':''}Attempts: ${Number(s.attempts)||0}</p></article>`;}).join('');}
function commandEntries(){return [...routes.filter((r,i)=>routes.findIndex(x=>x[0]===r[0])===i).map(([id,title])=>({title,kind:'Page',action:()=>navigate(id)})),...scenes.map((s,i)=>({title:s.title,kind:'Lesson',action:()=>{navigate('lab',i);if(state.screen==='lab')go(i);}})),...glossary.map(([title,description])=>({title,description,kind:'Concept',action:()=>{navigate('glossary');$('u-gloss-search').value=title;renderGlossary();}})),...presets.map(([title,description],i)=>({title,description,kind:'Preset',action:()=>loadPreset(i)})),...challenges.map(([,title])=>({title,kind:'Challenge',action:()=>navigate('challenges')})),...notebook.map(r=>({title:r.title,kind:'Notebook',action:()=>{navigate('notebook');$('u-book-search').value=r.title;renderBook();}}))];}
function renderSearch(){const q=$('u-query').value.toLowerCase().trim();searchItems=commandEntries().filter(x=>`${x.title} ${x.description||''} ${x.kind}`.toLowerCase().includes(q)).slice(0,30);searchIndex=Math.max(0,Math.min(searchIndex,searchItems.length-1));$('u-search-results').innerHTML=searchItems.map((x,i)=>`<button role="option" aria-selected="${i===searchIndex}" data-command="${i}">${esc(x.title)} <small class="muted">${esc(x.kind)}</small></button>`).join('')||'<p>No matching results.</p>';}
function openSearch(){searchFocus=document.activeElement;$('u-command').showModal();$('u-query').value='';searchIndex=0;renderSearch();$('u-query').focus();}function selectCommand(i){const item=searchItems[i];if(!item)return;$('u-command').close();item.action();}
function theme(){document.body.dataset.theme=document.body.dataset.theme==='dark'?'light':'dark';persist();}function teachToggle(){teach=!teach;document.body.classList.toggle('teach',teach);document.body.classList.remove('teach-hide-math');$('u-teach').textContent=teach?'Exit Teach':'Teach';$('u-teach-details').hidden=!teach;$('u-teach-details').textContent='Hide math';}
async function verifyPKI(){const generation=++token;$('u-pki-status').textContent='Signing and verifying local certificate records…';$('u-pki-result').textContent='';const result=await verifyChain(sessions.studio.draft,$('u-pki-case').value,$('u-pki-date').value);if(generation!==token||state.screen!=='pki')return;$('u-pki-status').textContent=result.status;$('u-pki-result').textContent=JSON.stringify(result,null,2);}
function enter(route){const welcome=route==='entry';document.body.classList.toggle('welcome',welcome);$('u-entry-open').hidden=!welcome;$('u-search-open').hidden=welcome;if(document.body.dataset.sandboxTheme==='wise'){const converter=document.querySelector('.converter');if(welcome)document.querySelector('#entry .entry-inner').append(converter);else $('u-preview-slot').append(converter);}if(teach&&!['lab','studio','playground','sandbox'].includes(route))teachToggle();document.body.classList.remove('nav-open');$('u-teach').hidden=!['lab','studio','playground','sandbox'].includes(route);$('u-teach').textContent=teach?'Exit Teach':'Teach';document.querySelectorAll('#unified-nav [data-view]').forEach(b=>{if(b.dataset.view===route)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});$('u-page-title').textContent=routes.find(r=>r[0]===route)?.[1]||'Welcome';if(route!=='home'&&route!=='entry'){recent=[route,...recent.filter(id=>id!==route)].slice(0,4);}if(route==='home'){$('u-recent').hidden=!recent.length;$('u-recent-list').innerHTML=recent.map(id=>`<button data-view="${id}">${esc(routes.find(r=>r[0]===id)[1])}</button>`).join('');const learning=options?.learning;$('u-resume-title').textContent=learning?.title?`Next scene: ${learning.title}`:'';$('u-dash-progress').textContent=learning?.reviewed==null?'Saved progress unavailable':`${learning.reviewed} of 16 scenes reviewed`;$('u-dash-bar').hidden=learning?.reviewed==null;$('u-dash-bar').value=learning?.reviewed??0;}if(sessions[route]){renderWorkspace();if(sessions[route].step===8&&sessions[route].run?.trust==='Verification pending')verifyRun(sessions[route],token);}if(route==='notebook')renderBook();if(route==='glossary')renderGlossary();if(route==='challenges')renderChallenges();if(route==='sandbox'&&Sandbox.model().origin&&!originSnapshot)originSnapshot=snapshot(Sandbox.model());progress();}
$('u-collapse').onclick=()=>{if(matchMedia("(max-width:900px)").matches)document.body.classList.remove("nav-open");else document.body.classList.toggle("compact");persist();};$('u-mobile-menu').onclick=()=>document.body.classList.toggle('nav-open');$('u-search-open').onclick=openSearch;$('u-search-close').onclick=()=>$('u-command').close();$('u-command').addEventListener('close',()=>searchFocus?.focus());$('u-query').oninput=()=>{searchIndex=0;renderSearch();};$('u-theme').onclick=theme;$('u-teach').onclick=teachToggle;$('u-teach-details').onclick=()=>{$('u-teach-details').textContent=document.body.classList.toggle('teach-hide-math')?'Show math':'Hide math';};
$('u-query').addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp','Enter'].includes(e.key)){e.preventDefault();if(e.key==='Enter')selectCommand(searchIndex);else{searchIndex=Math.max(0,Math.min(searchItems.length-1,searchIndex+(e.key==='ArrowDown'?1:-1)));renderSearch();$('u-search-results').children[searchIndex]?.scrollIntoView({block:'nearest'});}}});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!$('u-command').open)openSearch();}if(teach&&e.key==='Escape'){teachToggle();return;}if(teach&&!e.target.matches('input,textarea,select')&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();if(state.screen==='lab'){const b=$(e.key==='ArrowLeft'?'prev':'next');if(!b.disabled&&!b.hidden)b.click();}else if(current()){stop();jump(current().step+(e.key==='ArrowLeft'?-1:1));}}});
document.addEventListener('input',e=>{const t=e.target,s=current();if(s&&t.dataset.param){s.draft[t.dataset.param]=t.value;invalidateRun(s);}if(t.id==='u-event-search')renderEvents();if(t.id==='u-preset-filter'){const q=t.value.toLowerCase();document.querySelectorAll('[data-preset-item]').forEach(x=>x.hidden=!x.textContent.toLowerCase().includes(q));}if(t.id==='u-book-search')renderBook();if(t.id==='u-gloss-search')renderGlossary();if(t.dataset.recordTitle||t.dataset.recordNotes){const r=notebook.find(r=>r.id===(t.dataset.recordTitle||t.dataset.recordNotes));if(r){r[t.dataset.recordTitle?'title':'notes']=t.value;t.closest('article').querySelector('pre').textContent=report(r);persist();}}if(t.id==='u-pki-date'||t.id==='u-pki-case'){token++;$('u-pki-status').textContent='Configuration changed. Verify again.';$('u-pki-result').textContent='';}});
document.addEventListener('change',async e=>{const t=e.target,s=current();if(t.id==='u-scenario'&&s){s.scenario=t.value;invalidateRun(s);renderWorkspace();}if(t.id==='u-speed'&&s){s.speed=Number(t.value);if(timer)play();}if(t.id==='u-event-status'||t.id==='u-event-node')renderEvents();if(t.id==='u-import'&&t.files[0]){try{const f=t.files[0];if(f.size>1000000)throw Error('File exceeds 1 MB.');const d=JSON.parse(await f.text());if(d.version!==1||!Array.isArray(d.records)||d.records.length+notebook.length>100)throw Error('Invalid notebook schema or record count.');const records=d.records.map(validateRecord),ids=new Set(notebook.map(r=>r.id));for(const r of records){if(ids.has(r.id))throw Error('Duplicate record ID.');ids.add(r.id);}notebook.push(...records);persist();renderBook();$('u-book-status').textContent=`Imported ${records.length} records.`;}catch(err){$('u-book-status').textContent='Import rejected: '+err.message;}finally{t.value='';}}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const s=current();if(b.dataset.view){const lesson=b.dataset.lesson===undefined?undefined:Number(b.dataset.lesson);navigate(b.dataset.view,lesson);if(state.screen==='lab'&&lesson!==undefined)go(lesson);return;}if(b.dataset.preset!==undefined)return loadPreset(Number(b.dataset.preset));if(b.dataset.command!==undefined)return selectCommand(Number(b.dataset.command));if(b.dataset.jump!==undefined){stop();return jump(Number(b.dataset.jump));}if(b.dataset.restore)return restoreRecord(b.dataset.restore);if(b.dataset.delete){if(confirm('Delete this record?')){notebook=notebook.filter(r=>r.id!==b.dataset.delete);persist();renderBook();}return;}if(b.dataset.print){const article=b.closest('article');article.querySelector('details').open=true;document.querySelectorAll('#u-book-list article').forEach(x=>x.hidden=x!==article);window.print();document.querySelectorAll('#u-book-list article').forEach(x=>x.hidden=false);return;}
const id=b.dataset.check||b.dataset.hint||b.dataset.solution;if(id){const def=challenges.find(c=>c[0]===id),status=practical[id]||{attempts:0,done:false},feedback=$('feedback-'+id);if(b.dataset.hint)feedback.textContent=def[3];else if(b.dataset.solution)feedback.textContent=`Solution: ${def[4]()}. ${def[3]}`;else{status.attempts++;const correct=$('answer-'+id).value.trim().toLowerCase()===String(def[4]());status.done ||=correct;practical[id]=status;feedback.textContent=`${correct?'Correct. '+def[3]:'Try again. '+def[3]} Attempts: ${status.attempts}`;persist();}return;}
switch(b.dataset.u){case 'theme':return theme();case 'run':if(s){stop();token++;prepare(s);return jump(8);}break;case 'step':if(s){stop();return jump(s.step+1);}break;case 'back':if(s){stop();return jump(s.step-1);}break;case 'play':return play();case 'pause':return stop();case 'replay':return play(true);case 'reset-run':if(s){stop();token++;s.run=null;s.step=-1;s.baseline=null;return renderStage();}break;case 'generate':if(s){const p=ToyRSA.generate(Number(s.draft.bits));Object.assign(s.draft,{p:String(p.p),q:String(p.q)});invalidateRun(s);return renderWorkspace();}break;case 'clear-log':if(s){s.clearAt=s.run?.events.length||0;return renderEvents();}break;case 'save':return saveExperiment();case 'to-sandbox':if(s){if(options?.onStudioTransfer){if(confirm('Apply these parameters to the current Sandbox graph?'))options.onStudioTransfer({...s.draft});}else if(confirm('Replace the current Sandbox topology?')){Sandbox.replace(VirtualLab.preset('exchange',s.draft));return navigate('sandbox');}}break;case 'restart-lesson':if(originSnapshot&&confirm('Restore the transferred lesson configuration?')){Sandbox.replace(restoreTopology(originSnapshot));persist();}else if(!originSnapshot)alert('Open a lesson configuration in Sandbox first.');break;case 'export':{const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,records:notebook},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='cipherlab-notebook.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}case 'verify-pki':return verifyPKI();}
if(b.dataset.action==='sb-open'){originSnapshot=snapshot(Sandbox.model());}if(b.dataset.sb||b.dataset.start||b.dataset.action)queueMicrotask(persist);});
window.addEventListener('pagehide',persist);document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();persist();}});dashboard();renderGlossary();renderChallenges();progress();return{enter,leave,persist,progress,calculate,verifyChain,adapter,restoreTopology,snapshot,validateRecord,sessions};})();
window.addEventListener("popstate",()=>{
  const next=options?.screenFromHistory?.();
  if(next&&next!==state.screen)navigate(next);
});
const __initialScreen=(options&&options.initialScreen)||'home';
navigate(__initialScreen);
if(options?.transfer&&!options.transferApplied)options.markTransferApplied?.();
if(options&&typeof options.initialLesson==='number'){go(options.initialLesson);}
document.activeElement?.blur();

  };
  __run(__docProxy, __winProxy);
  return function cleanup() {
    while (__cleanups.length) {
      try { __cleanups.pop()(); } catch (_) {}
    }
  };
};
})();
