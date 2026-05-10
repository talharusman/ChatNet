import React, { useEffect } from 'react';
import { useAuth } from './hooks/useAuth';
import { AuthPage } from './pages/AuthPage';
import { ChatPage } from './pages/ChatPage';

const SITE_NAME = 'ChatNet';
const SITE_DESCRIPTION = 'ChatNet is a real-time chat and voice calling app with presence, direct messaging, and WebRTC audio calls.';

function getSiteUrl() {
  const configuredUrl = import.meta.env.VITE_SITE_URL;

  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, '');
  }

  return window.location.origin.replace(/\/+$/, '');
}

function setOrCreateTag(selector, createTag) {
  const existingTag = document.head.querySelector(selector);

  if (existingTag) {
    return existingTag;
  }

  const newTag = createTag();
  document.head.appendChild(newTag);
  return newTag;
}

function setMetaTag(attributeName, attributeValue, content) {
  const tag = setOrCreateTag(`meta[${attributeName}="${attributeValue}"]`, () => {
    const meta = document.createElement('meta');
    meta.setAttribute(attributeName, attributeValue);
    return meta;
  });

  tag.setAttribute('content', content);
}

function updateSeo(pageTitle, canonicalPath, ogImagePath) {
  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}${canonicalPath}`;
  const ogImageUrl = `${siteUrl}${ogImagePath}`;

  document.title = pageTitle;
  setMetaTag('name', 'description', SITE_DESCRIPTION);
  setMetaTag('property', 'og:site_name', SITE_NAME);
  setMetaTag('property', 'og:type', 'website');
  setMetaTag('property', 'og:title', pageTitle);
  setMetaTag('property', 'og:description', SITE_DESCRIPTION);
  setMetaTag('property', 'og:url', canonicalUrl);
  setMetaTag('property', 'og:image', ogImageUrl);
  setMetaTag('name', 'twitter:card', 'summary_large_image');
  setMetaTag('name', 'twitter:title', pageTitle);
  setMetaTag('name', 'twitter:description', SITE_DESCRIPTION);
  setMetaTag('name', 'twitter:image', ogImageUrl);

  const canonicalLink = setOrCreateTag('link[rel="canonical"]', () => {
    const link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    return link;
  });

  canonicalLink.setAttribute('href', canonicalUrl);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: canonicalUrl,
    applicationCategory: 'CommunicationApplication',
    operatingSystem: 'Web',
    image: ogImageUrl,
    browserRequirements: 'JavaScript enabled',
    author: {
      '@type': 'Organization',
      name: SITE_NAME,
    },
  };

  const jsonLdScript = setOrCreateTag('script[type="application/ld+json"]#chatnet-jsonld', () => {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'chatnet-jsonld';
    return script;
  });

  jsonLdScript.textContent = JSON.stringify(jsonLd);
}

/**
 * Main App component: Routes based on authentication state.
 */
function App() {
  const { session, loading } = useAuth();

  useEffect(() => {
    if (loading) {
      updateSeo('ChatNet | Loading', '/', '/og-image.svg');
      return;
    }

    updateSeo(
      session ? 'ChatNet | Chat and voice calling' : 'ChatNet | Sign in',
      '/',
      '/og-image.svg',
    );
  }, [loading, session]);

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <p>Initializing session...</p>
      </div>
    );
  }

  return session ? <ChatPage /> : <AuthPage />;
}

const styles = {
  loadingContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    fontSize: '1rem',
    color: '#666',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    backgroundColor: '#f5f5f5',
  },
};

export default App;
