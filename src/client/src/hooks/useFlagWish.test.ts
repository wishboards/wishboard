import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import useFlagWish from './useFlagWish';

describe('useFlagWish', () => {
  let fetchSpy: any;
  let onSuccessMock: any;
  let onErrorMock: any;

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true } as any);
    onSuccessMock = vi.fn();
    onErrorMock = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('aborts if user cancels confirmation', () => {
    const { result } = renderHook(() => useFlagWish(onSuccessMock, onErrorMock));
    act(() => result.current.requestFlag('wish-123'));
    expect(result.current.pendingFlagId).toBe('wish-123');

    act(() => result.current.cancelFlag());
    expect(result.current.pendingFlagId).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(onSuccessMock).not.toHaveBeenCalled();
  });

  it('calls fetch and onSuccess when confirmed and successful', async () => {
    const { result } = renderHook(() => useFlagWish(onSuccessMock, onErrorMock));
    act(() => result.current.requestFlag('wish-456'));
    await act(async () => {
      await result.current.confirmFlag();
    });

    expect(fetchSpy).toHaveBeenCalledWith('/api/wishes/wish-456/flag', { method: 'POST' });
    expect(onSuccessMock).toHaveBeenCalledWith('wish-456');
    expect(result.current.flagNotice).toMatch(/flagged for organiser review/i);
  });

  it('calls onError if response is not ok', async () => {
    fetchSpy.mockResolvedValue({ ok: false } as any);

    const { result } = renderHook(() => useFlagWish(onSuccessMock, onErrorMock));
    act(() => result.current.requestFlag('wish-789'));
    await act(async () => {
      await result.current.confirmFlag();
    });

    expect(fetchSpy).toHaveBeenCalled();
    expect(onSuccessMock).not.toHaveBeenCalled();
    expect(onErrorMock).toHaveBeenCalledWith('Failed to flag the wish.');
  });

  it('calls onError if fetch throws', async () => {
    fetchSpy.mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useFlagWish(onSuccessMock, onErrorMock));
    act(() => result.current.requestFlag('wish-999'));
    await act(async () => {
      await result.current.confirmFlag();
    });

    expect(fetchSpy).toHaveBeenCalled();
    expect(onSuccessMock).not.toHaveBeenCalled();
    expect(onErrorMock).toHaveBeenCalledWith('Network error');
  });
});
