"use client";

import {useState} from "react";
import {rsaReference} from "../../../packages/crypto-education";
import {DomainVisual} from "./domain-visuals";
import {Button,Input} from "./ui";
import {ExecutionStatus,OperationResult} from "./workbench";

export function LandingRsaDemo() {
  const [message,setMessage]=useState("65");
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  const [result,setResult]=useState<{
    message:string; ciphertext:string; recovered:string;
  } | null>(null);

  function run(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input=message.trim();
    setResult(null);
    setError("");
    if (!/^\d{1,4}$/.test(input) || Number(input)>3232) {
      setError("Enter a whole number from 0 to 3232.");
      return;
    }
    setPending(true);
    window.requestAnimationFrame(()=>{
      const {ciphertext,recovered}=rsaReference(input);
      setResult({message:String(Number(input)),ciphertext,recovered});
      setPending(false);
    });
  }

  return <section className="p1f-visual-stage p1f-rsa-demo" aria-labelledby="rsa-demonstration">
    <div className="p1f-visual-meta">
      <h2 id="rsa-demonstration" className="p1f-visual-title">RSA demonstration</h2>
      <p className="p1f-visual-desc">Encrypt and recover an integer using the classroom public key (17, 3233).</p>
    </div>
    <div className="p1f-visual-svg-wrap"><DomainVisual slug="cryptography" exchange={result}/></div>
    <form className="workbench" onSubmit={run}>
      <div className="p1f-demo-fields">
        <Input label="Plaintext" inputMode="numeric" autoComplete="off" disabled={pending} value={message}
          error={error || undefined} onChange={event=>{setMessage(event.target.value);setResult(null);setError("");}}/>
        <Button className="primary" type="submit" disabled={pending}>Run RSA demonstration</Button>
      </div>
      {pending && <ExecutionStatus state="running" announce/>}
      {result && <div role="status" aria-atomic="true">
        <OperationResult values={[
          {label:"Original message",value:result.message},
          {label:"Ciphertext",value:result.ciphertext},
          {label:"Recovered message",value:result.recovered},
        ]}/>
        <strong>{result.message === result.recovered ? "Round trip matched" : "Round trip mismatch"}</strong>
      </div>}
      <p className="p1f-visual-desc">This small textbook example illustrates the calculation. Use it with classroom values only.</p>
    </form>
  </section>;
}
