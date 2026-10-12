import Link from "next/link";

// Each object describes one feature card shown on the page.
const features = [
  {
    number: "01",
    title: "Discover activities",
    description:
      "Find things to do, explore new places, and discover activities that match your interests.",
  },
  {
    number: "02",
    title: "Meet your people",
    description:
      "Review profiles and connect with people who enjoy similar activities and experiences.",
  },
  {
    number: "03",
    title: "Build connections",
    description:
      "Turn shared plans into meaningful social connections, one experience at a time.",
  },
];

// This is the React component that renders the home page.
export default function Home() {
  return (
    <main
      style={{
        flex: 1,
        background: "#adb299",
        color: "#292d24",
      }}
    >
      {/* HERO SECTION: The first section visitors see. */}
      <section
        style={{
          maxWidth: 1120,
          margin: "0 auto",
          padding: "76px 24px 64px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: 40,
          alignItems: "center",
        }}
      >
        {/* Left side: headline, description, and links. */}
        <div>
          <p
            style={{
              display: "inline-block",
              background: "#ede9fe",
              color: "#6d28d9",
              padding: "8px 13px",
              borderRadius: 999,
              fontSize: 13,
              fontWeight: 700,
              margin: 0,
            }}
          >
            DISCOVER ACTIVITIES. MEET YOUR PEOPLE.
          </p>

          <h1
            style={{
              fontSize: "clamp(42px, 6vw, 70px)",
              lineHeight: 1.08,
              letterSpacing: "-2px",
              margin: "22px 0 18px",
              maxWidth: 650,
            }}
          >
            Your next great story starts{" "}
            <span style={{ color: "#6d28d9" }}>together.</span>
          </h1>

          <p
            style={{
              fontSize: 18,
              lineHeight: 1.8,
              color: "#64748b",
              maxWidth: 540,
              marginBottom: 28,
            }}
          >
            Find activities, meet people who share your interests, and turn
            everyday plans into memorable experiences with Brulys.
          </p>

          {/* Primary and secondary calls to action. */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <Link
              href="/signup"
              style={{
                display: "inline-block",
                padding: "14px 22px",
                borderRadius: 10,
                background: "#6d28d9",
                color: "#ffffff",
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              Get Started →
            </Link>

            <Link
              href="/explore"
              style={{
                display: "inline-block",
                padding: "14px 22px",
                borderRadius: 10,
                border: "1px solid #d1d5db",
                color: "#172033",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Explore Activities
            </Link>
          </div>

          <p style={{ color: "#64748b", marginTop: 20, fontSize: 14 }}>
            Already part of Brulys?{" "}
            <Link
              href="/login"
              style={{
                color: "#6d28d9",
                fontWeight: 700,
              }}
            >
              Log in
            </Link>
          </p>
        </div>

        {/* Right side: a decorative preview, not live activity data. */}
        <div
          style={{
            background: "linear-gradient(135deg, #ede9fe, #dbeafe)",
            borderRadius: 28,
            padding: 24,
            minHeight: 350,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 370,
              padding: 26,
              borderRadius: 22,
              background: "#ffffff",
              boxShadow: "0 20px 60px rgba(30, 41, 59, 0.12)",
            }}
          >
            <p
              style={{
                color: "#6d28d9",
                fontSize: 12,
                fontWeight: 800,
                letterSpacing: 1.5,
                marginTop: 0,
              }}
            >
              A WORLD OF POSSIBILITIES
            </p>

            <h2 style={{ fontSize: 28, lineHeight: 1.25 }}>
              Make room for something new.
            </h2>

            <p style={{ color: "#64748b", lineHeight: 1.7 }}>
              A few ideas for your next shared experience.
            </p>

            {[
              { emoji: "☕", title: "Coffee & conversations" },
              { emoji: "🏞️", title: "Explore somewhere new" },
              { emoji: "🎨", title: "Try a new hobby" },
            ].map((idea) => (
              <div
                key={idea.title}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "13px 0",
                  borderTop: "1px solid #f1f5f9",
                }}
              >
                <span style={{ fontSize: 25 }} aria-hidden="true">
                  {idea.emoji}
                </span>
                <span style={{ fontWeight: 600 }}>{idea.title}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES SECTION: Explains the product to visitors. */}
      <section
        style={{
          background: "#b89494",
          padding: "64px 24px 76px",
        }}
      >
        <div style={{ maxWidth: 1120, margin: "0 auto" }}>
          <p
            style={{
              color: "#6d28d9",
              fontWeight: 800,
              fontSize: 13,
              letterSpacing: 1.5,
            }}
          >
            HOW BRULYS WORKS
          </p>

          <h2
            style={{
              fontSize: "clamp(30px, 4vw, 44px)",
              margin: "12px 0",
            }}
          >
            Less scrolling. More living.
          </h2>

          <p
            style={{
              color: "#64748b",
              fontSize: 17,
              lineHeight: 1.8,
              maxWidth: 650,
              marginBottom: 32,
            }}
          >
            Great connections often begin with something simple: a shared
            interest, a new activity, or a plan made together.
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: 20,
            }}
          >
            {features.map((feature) => (
              <article
                key={feature.number}
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: 18,
                  padding: 24,
                  background: "#ffffff",
                }}
              >
                <p
                  style={{
                    color: "#7c3aed",
                    fontWeight: 800,
                    fontSize: 13,
                    marginTop: 0,
                  }}
                >
                  STEP {feature.number}
                </p>

                <h3 style={{ fontSize: 22, margin: "12px 0" }}>
                  {feature.title}
                </h3>

                <p
                  style={{ color: "#64748b", lineHeight: 1.8, marginBottom: 0 }}
                >
                  {feature.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL SECTION: Encourages visitors to create an account. */}
      <section
        style={{
          maxWidth: 1120,
          margin: "0 auto",
          padding: "64px 24px",
          textAlign: "center",
        }}
      >
        <h2 style={{ fontSize: "clamp(30px, 4vw, 44px)" }}>
          Your next experience is out there.
        </h2>

        <p
          style={{
            color: "#64748b",
            fontSize: 17,
            lineHeight: 1.8,
            marginBottom: 26,
          }}
        >
          Start with an interest. Discover an activity. Meet someone new.
        </p>

        <Link
          href="/signup"
          style={{
            display: "inline-block",
            padding: "14px 24px",
            background: "#6d28d9",
            color: "#ffffff",
            fontWeight: 700,
            borderRadius: 10,
            textDecoration: "none",
          }}
        >
          Join Brulys
        </Link>
      </section>

      {/* FOOTER: A small closing line for the page. */}
      <footer
        style={{
          borderTop: "1px solid #e5e7eb",
          padding: 22,
          textAlign: "center",
          background:"#f2f3ed",
          color: "#000000",
          fontSize: 14,
        }}
      >
        © {new Date().getFullYear()} Brulys. Built around shared experiences.
      </footer>
    </main>
  );
}
