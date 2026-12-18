import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import AttributeInput from './AttributeInput';
import React from 'react';
import { useEventProfile } from '../EventProfileContext';

describe('AttributeInput', () => {
  it('renders suggestions as pills', () => {
    const suggestions = ['woman', 'man', 'non-binary'];
    render(
      <AttributeInput
        value=""
        onChange={() => {}}
        placeholder="Enter gender"
        suggestions={suggestions}
      />
    );
    suggestions.forEach((s) => {
      expect(screen.getByRole('button', { name: new RegExp(`\\b${s}\\b`) })).toBeInTheDocument();
    });
  });

  it('adds suggestion to value when pill is clicked', () => {
    const onChange = vi.fn();
    render(
      <AttributeInput
        value="woman"
        onChange={onChange}
        placeholder="Enter gender"
        suggestions={['woman', 'man', 'non-binary']}
      />
    );
    const manPill = screen.getByRole('button', { name: /\bman\b/ });
    fireEvent.click(manPill);
    expect(onChange).toHaveBeenCalledWith('woman, man');
  });

  it('removes suggestion from value when active pill is clicked', () => {
    const onChange = vi.fn();
    render(
      <AttributeInput
        value="woman, man"
        onChange={onChange}
        placeholder="Enter gender"
        suggestions={['woman', 'man', 'non-binary']}
      />
    );
    const manPill = screen.getByRole('button', { name: /\bman\b/ });
    fireEvent.click(manPill);
    expect(onChange).toHaveBeenCalledWith('woman');
  });

  it('handles text input typing', () => {
    const onChange = vi.fn();
    render(
      <AttributeInput
        value="woman"
        onChange={onChange}
        placeholder="Enter gender"
        suggestions={['woman', 'man', 'non-binary']}
      />
    );
    const input = screen.getByPlaceholderText('Enter gender');
    fireEvent.change(input, { target: { value: 'woman, agender' } });
    expect(onChange).toHaveBeenCalledWith('woman, agender');
  });

  it('renders gender icons with correct stroke colors on suggestions', () => {
    render(
      <AttributeInput
        value=""
        onChange={() => {}}
        placeholder="Enter gender"
        suggestions={['woman', 'man']}
      />
    );

    const womanPill = screen.getByRole('button', { name: /\bwoman\b/ });
    const manPill = screen.getByRole('button', { name: /\bman\b/ });

    const womanSvg = womanPill.querySelector('svg');
    const manSvg = manPill.querySelector('svg');

    expect(womanSvg).toBeInTheDocument();
    expect(womanSvg).toHaveAttribute('stroke', '#d81b60');

    expect(manSvg).toBeInTheDocument();
    expect(manSvg).toHaveAttribute('stroke', '#1565c0');
  });

  it('renders custom image stickers on suggestions', () => {
    vi.mocked(useEventProfile).mockReturnValue({
      stickers: {
        role: {
          presenter: { type: 'image', src: '/assets/presenter.png' },
        },
      },
    } as any);

    render(
      <AttributeInput
        category="role"
        value=""
        onChange={() => {}}
        placeholder="Enter role"
        suggestions={['presenter']}
      />
    );

    const pill = screen.getByRole('button', { name: /presenter/ });
    const img = pill.querySelector('img');
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('src', '/assets/presenter.png');
  });

  it('renders warning alert banner and border styling when warning prop is provided', () => {
    render(
      <AttributeInput
        value=""
        onChange={() => {}}
        placeholder="Enter gender"
        suggestions={['woman']}
        warning="Conflicting attributes selected"
      />
    );

    expect(screen.getByText('Conflicting attributes selected')).toBeInTheDocument();
    const input = screen.getByPlaceholderText('Enter gender');
    expect(input.style.borderColor).toBe('var(--wb-danger, #e53935)');
  });

  it('renders flag and heart sticker types correctly across categories', () => {
    vi.mocked(useEventProfile).mockReturnValue({
      stickers: {
        orientation: {
          lesbian: { type: 'flag', class: 'flag-lesbian' },
          bi: { type: 'heart', class: 'heart-bi' },
        },
      },
    } as any);

    render(
      <AttributeInput
        value=""
        onChange={() => {}}
        placeholder="Enter orientation"
        suggestions={['lesbian', 'bi']}
      />
    );

    const lesbianPill = screen.getByRole('button', { name: /\blesbian\b/ });
    expect(lesbianPill.querySelector('.pill-flag.flag-lesbian')).toBeInTheDocument();

    const biPill = screen.getByRole('button', { name: /\bbi\b/ });
    expect(biPill.querySelector('.pill-flag-heart.heart-bi')).toBeInTheDocument();
  });
});
