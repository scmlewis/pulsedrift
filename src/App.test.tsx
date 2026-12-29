import { beforeEach, describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { App } from './App';
import { useAppStore } from './store/useAppStore';

describe('PulseDrift App UI', () => {
  beforeEach(() => {
    localStorage.clear();
    useAppStore.getState().resetTimer();
    useAppStore.getState().setDuration(600);
    useAppStore.getState().setActiveModal(null);
    useAppStore.getState().toggleFocusMode(false);
  });

  it('renders default 10:00 timer and switches presets', async () => {
    await act(async () => {
      render(<App />);
    });
    expect(screen.getByTestId('timer-display')).toHaveTextContent('10:00');

    fireEvent.click(screen.getByRole('button', { name: '5 min' }));
    expect(screen.getByTestId('timer-display')).toHaveTextContent('5:00');
  });

  it('applies mood recommendation and opens settings & history modals', async () => {
    await act(async () => {
      render(<App />);
    });

    fireEvent.click(screen.getByRole('button', { name: 'Tired' }));
    expect(screen.getByTestId('timer-display')).toHaveTextContent('5:00');

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close Settings' }));
    expect(screen.queryByRole('dialog', { name: 'Settings' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Session History' }));
    expect(screen.getByRole('dialog', { name: 'Session History' })).toBeInTheDocument();
  });

  it('toggles light/dark theme cleanly', async () => {
    await act(async () => {
      render(<App />);
    });
    const themeBtn = screen.getByRole('button', { name: 'Toggle Light or Dark Theme' });
    fireEvent.click(themeBtn);
    expect(document.documentElement.dataset.theme).toBe('light');

    fireEvent.click(themeBtn);
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });
});
