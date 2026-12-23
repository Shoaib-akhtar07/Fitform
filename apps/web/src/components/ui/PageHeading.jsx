export default function PageHeading({ eyebrow, title, description, action, featured = false }) {
  return (
    <div className={featured ? "hero featured" : "hero"}>
      {eyebrow && <span className="kicker">{eyebrow}</span>}
      <h1>{title}</h1>
      {description && <p>{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
