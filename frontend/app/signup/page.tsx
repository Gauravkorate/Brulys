"use client";

export default function Signup() {
  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const form = new FormData(e.currentTarget);
    const data = Object.fromEntries(form);

    const res = await fetch("http://localhost:5000/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    console.log(await res.json());
  }

  return (
    <form onSubmit={handleSignup}>
      <input name="email" type="email" placeholder="Email" required />
      <input name="password" type="password" placeholder="Password" required />
      <input name="dateOfBirth" type="date" required />
      <button type="submit">Sign Up</button>
    </form>
  );
}