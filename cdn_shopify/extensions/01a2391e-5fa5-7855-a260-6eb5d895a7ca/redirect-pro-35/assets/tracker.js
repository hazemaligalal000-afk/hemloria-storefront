const API_HOST = "https://redirect-pro.scayla.app";
const ACCESS_TOKEN_META_NAME = "redirect-pro-storefront-access-token";
const PAGE_TYPE_META_NAME = "redirect-pro-page-type";
const SHOP_DOMAIN_META_NAME = "redirect-pro-shop-domain";

const query = `
  {
    metaobjects(first: 100, type: "$app:live_redirect") {
      nodes {
        id
        fields {
          key
          value
        }
      }
    }
  }
`;

async function checkForMatchingLiveRedirect(extraQs) {
  const accessKey = document.querySelector(
    `meta[name="${ACCESS_TOKEN_META_NAME}"]`,
  )?.content;

  if (!accessKey) return false;

  const data = await fetch("/api/2026-01/graphql.json", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": accessKey,
    },
    body: JSON.stringify({ query }),
  })
    .then((res) => res.json())
    .then((res) => res.data?.metaobjects?.nodes ?? []);

  const fromPath = window.location.pathname + (!!extraQs ? `?${extraQs}` : "");

  for (const liveRedirect of data) {
    const match =
      liveRedirect.fields.find((field) => field.key === "from")?.value ===
      fromPath;

    if (match) return true;
  }

  return false;
}

async function processHit(type, extraQs) {
  const shop =
    document.querySelector(`meta[name="${SHOP_DOMAIN_META_NAME}"]`)?.content ??
    "";

  const qs = new URLSearchParams({
    host: window.location.host,
    path: window.location.pathname,
    type,
    shop,
  }).toString();

  return fetch(
    `${API_HOST}/api/public/extension?${qs}` + (!!extraQs ? `&${extraQs}` : ""),
  )
    .then((res) => res.json())
    .then((res) => res.data.redirect);
}

async function run() {
  const pageType = document.querySelector(
    `meta[name="${PAGE_TYPE_META_NAME}"]`,
  ).content;

  const extraQs = window.location.search.substring(1);

  let redirect;

  if (pageType === "404") {
    redirect = await processHit("broken", extraQs);
  } else {
    const hasLiveRedirect = await checkForMatchingLiveRedirect(extraQs);
    if (hasLiveRedirect) redirect = await processHit("live", extraQs);
  }

  if (!redirect) return;

  if (redirect.match(/^https/gi)) {
    window.location.replace(redirect);
  } else {
    window.location.replace(window.location.origin + redirect);
  }
}

run();
