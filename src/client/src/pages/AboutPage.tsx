import React from 'react';
import { WISHBOARD_COPY } from '../constants';

export default function AboutPage() {
  return (
    <section>
      <h1>About Wishboard</h1>
      <p>{WISHBOARD_COPY.description}</p>
      <p style={{ color: 'var(--wb-text-muted, #64748b)', fontSize: '0.9rem' }}>
        Version: {import.meta.env.VITE_APP_VERSION || 'dev'}
      </p>

      <h2>Features</h2>
      <ul>
        <li>
          <strong>Completely Offline:</strong> Wishboard runs entirely on a local network, such as a
          Raspberry Pi Wi-Fi hotspot. No internet required.
        </li>
        <li>
          <strong>Privacy First:</strong> Anonymous wishes and local-only data storage ensure your
          information stays private.
        </li>
        <li>
          <strong>Smart Matchmaking:</strong> Automatically filter and find wishes using this
          event&apos;s matching categories and rules.
        </li>
        <li>
          <strong>Big Screen Mode:</strong> Cycle through active wishes automatically like a
          physical bulletin board.
        </li>
        <li>
          <strong>Mobile First:</strong> Navigate effortlessly on kiosk tablets or scan QR codes to
          continue seamlessly on your phone.
        </li>
      </ul>

      <h2>Data Retention &amp; Wish Removal</h2>
      <p>
        Wishes and messages are stored on the event&apos;s Wishboard instance. You can edit or
        delete your wish at any time using your saved manage link/passphrase (or from{' '}
        <a href="#account">My Account</a> if signed in). To request removal of another wish, use the
        Flag button on the wish card or speak with an event organiser.
      </p>

      <h2>Open Source</h2>
      <p>
        Wishboard is open source and available on GitHub. We welcome contributions, bug reports, and
        feature requests!
      </p>
      <p>
        <a
          href={import.meta.env.VITE_GITHUB_REPO}
          target="_blank"
          rel="noopener noreferrer"
          className="secondary-button"
          style={{ display: 'inline-block', textDecoration: 'none' }}
        >
          View Source on GitHub
        </a>
      </p>
    </section>
  );
}
