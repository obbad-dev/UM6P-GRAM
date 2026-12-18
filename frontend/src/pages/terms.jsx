import { Link } from 'react-router-dom'

export default function Terms() {
  return (
    <main className="min-h-screen bg-page px-5 py-10">
      <article className="max-w-3xl mx-auto bg-white border border-border rounded-xl p-6 md:p-10">

        <h1 className="text-3xl font-bold text-heading">
          Terms of Service
        </h1>

        <div className="mt-6 space-y-6 text-copy leading-7">

          <section>
            <h2 className="text-lg font-semibold text-heading">
              1. Acceptance of terms
            </h2>
            <p>
              By using UM6P-GRAM, you agree to follow these terms
              and respect other members of the campus community.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-heading">
              2. User accounts
            </h2>
            <p>
              You must provide accurate information when creating
              your account. You are responsible for keeping your
              password confidential and protecting your account.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-heading">
              3. Acceptable use
            </h2>
            <p>
              Users must not publish offensive or illegal content,
              harass other users, send spam, impersonate others
              or attempt to access unauthorized accounts.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-heading">
              4. User content
            </h2>
            <p>
              You are responsible for the posts, images and messages
              you share. Only upload content that you own or have
              permission to share.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-heading">
              5. Respect for privacy
            </h2>
            <p>
              You must respect the privacy of other users and avoid
              sharing their personal information or private messages
              without permission.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-heading">
              6. Service availability
            </h2>
            <p>
              UM6P-GRAM may temporarily become unavailable during
              maintenance, updates or technical difficulties.
            </p>
          </section>

        </div>

        <Link
          to="/"
          className="inline-block mt-8 text-primary font-semibold hover:underline"
        >
          Back to UM6P-GRAM
        </Link>

      </article>
    </main>
  )
}