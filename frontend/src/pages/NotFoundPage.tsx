import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <section className="items-page">
      <h2>Page not found</h2>
      <Link className="link-button" to="/">
        Back to home
      </Link>
    </section>
  )
}
