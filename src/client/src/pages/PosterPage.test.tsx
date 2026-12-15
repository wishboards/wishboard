import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PosterPage from './PosterPage';

const setConfig = (cfg: Record<string, unknown> | undefined) => {
  (globalThis as Record<string, unknown>).__WISHBOARD_CONFIG__ = cfg;
};

describe('PosterPage', () => {
  afterEach(() => {
    setConfig(undefined);
    vi.unstubAllEnvs();
  });

  it('fails closed when Wi-Fi password and domain are unconfigured in kiosk/local mode', () => {
    vi.stubEnv('VITE_WIFI_PASSWORD', '');
    vi.stubEnv('VITE_WISHBOARD_DOMAIN', '');
    render(<PosterPage />);

    expect(screen.getByText('Wishboard')).toBeInTheDocument();
    expect(screen.getByText('Scan to Connect')).toBeInTheDocument();
    expect(screen.queryByText('Wishboard_WiFi')).not.toBeInTheDocument();
    expect(screen.queryByText('wishboard.painless-computing.com')).not.toBeInTheDocument();
    expect(screen.getByText(/Wi-Fi password not configured/)).toBeInTheDocument();
    expect(screen.getByText(/Domain not configured/)).toBeInTheDocument();

    // Checks that the two action sections render
    expect(screen.getByText('🪄 Create')).toBeInTheDocument();
    expect(screen.getByText('🔍 Match')).toBeInTheDocument();
  });

  it('renders Wi-Fi instructions when VITE_WIFI_PASSWORD is configured', () => {
    vi.stubEnv('VITE_WIFI_PASSWORD', 'event-secret-pass');
    setConfig({ domain: 'pi.wishboards.local' });
    render(<PosterPage />);

    expect(screen.getByText('Wishboard_WiFi')).toBeInTheDocument();
    expect(screen.getByText('event-secret-pass')).toBeInTheDocument();
    expect(screen.getByText(/Wishboard opens automatically upon connecting/)).toBeInTheDocument();
    expect(screen.getByText('pi.wishboards.local')).toBeInTheDocument();
  });

  it('shows the server-configured domain in serverless mode', () => {
    setConfig({ isServerless: true, domain: 'demo.wishboards.app' });
    render(<PosterPage />);
    expect(screen.getByText('demo.wishboards.app')).toBeInTheDocument();
  });

  it('fails closed in serverless mode when domain is unconfigured on localhost', () => {
    vi.stubEnv('VITE_WISHBOARD_DOMAIN', '');
    setConfig({ isServerless: true });
    render(<PosterPage />);
    expect(screen.queryByText('wishboard.painless-computing.com')).not.toBeInTheDocument();
    expect(screen.getByText(/Domain not configured/)).toBeInTheDocument();
  });

  it('hides Wi-Fi instructions and shows Scan to Visit when in serverless mode', () => {
    setConfig({ isServerless: true, domain: 'demo.wishboards.app' });
    render(<PosterPage />);
    expect(screen.queryByText('Scan to Connect')).not.toBeInTheDocument();
    expect(screen.getByText('Scan to Visit')).toBeInTheDocument();
  });
});
