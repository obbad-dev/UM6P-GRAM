import { Link } from 'react-router-dom'

export default function Privacy() {
  return (
    <main className="min-h-screen bg-page px-5 py-10">
      <article className="max-w-3xl mx-auto bg-white border border-border rounded-xl p-6 md:p-10">

        <h1 className="text-3xl font-bold text-heading">
          Privacy Policy
        </h1>

        <div className="mt-6 space-y-6 text-copy leading-7">

          <section>
            <h2 className="text-lg font-semibold text-heading">
              1. Information we collect
            </h2>
            <p>
              UM6P-GRAM collects your full name, username, email address,
              school and optional profile information. We also store
              your posts, uploaded images, likes, connections and messages.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-heading">
              2. How we use your information
            </h2>
            <p>
              We use your information to manage your account, display
              your profile, publish your posts and allow you to
              communicate with other users.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-heading">
              3. Information visibility
            </h2>
            <p>
              Other users can see information such as your full name,
              username, school and profile picture. Your posts may
              appear in other users' feeds.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-heading">
              4. Account security
            </h2>
            <p>
              We store passwords as hashes and use session cookies
              to keep you authenticated.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-heading">
              5. Managing your information
            </h2>
            <p>
              You can update your profile information, edit or delete
              your posts, and manage your connections through the application.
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