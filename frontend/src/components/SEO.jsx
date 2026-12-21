import { Helmet } from "react-helmet-async";

export default function SEO({
  title = "SNIP - Free URL Shortener",
  description = "Shorten long URLs instantly with SNIP. Create, manage and track your short links easily.",
}) {
  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content="URL shortener, short links, link management, SNIP" />
      <meta name="robots" content="index, follow" />

      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content="website" />
    </Helmet>
  );
}