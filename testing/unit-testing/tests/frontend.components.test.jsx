import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';

import Avatar from '../../../frontend/src/components/Avatar.jsx';
import LoadingSpinner from '../../../frontend/src/components/LoadingSpinner.jsx';
import Modal from '../../../frontend/src/components/Modal.jsx';
import CodeExecutionPanel from '../../../frontend/src/components/CodeExecutionPanel.jsx';
import { LANGUAGES, LANGUAGE_LIST } from '../../../frontend/src/services/languages.js';
import {
  getApiBaseUrl,
  getSocketUrl,
  getCustomServerUrl,
  setCustomServerUrl,
} from '../../../frontend/src/services/serverConfig.js';

describe('CodeConnect Frontend Unit Tests (React Testing Library)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('LoadingSpinner renders accessible label and optional fullScreen backdrop', () => {
    const { container } = render(<LoadingSpinner fullScreen label="Loading CodeConnect..." />);
    expect(screen.getByText('Loading CodeConnect...')).toBeInTheDocument();
    expect(container.firstChild.className).toContain('min-h-screen');
  });

  it('Avatar computes user initials when no avatar image URL is set', () => {
    render(<Avatar user={{ name: 'Raja Reddy' }} status="online" />);
    expect(screen.getByText('RR')).toBeInTheDocument();
  });

  it('Avatar renders single-word initials and img element when avatar URL is provided', () => {
    const { rerender } = render(<Avatar user={{ name: 'Dominic' }} />);
    expect(screen.getByText('DO')).toBeInTheDocument();

    rerender(<Avatar user={{ name: 'Dominic', avatar: 'https://example.com/a.png' }} />);
    const img = screen.getByAltText('Dominic');
    expect(img).toHaveAttribute('src', 'https://example.com/a.png');
  });

  it('Modal does not render when closed, renders title/children when open, and responds to Escape', () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <Modal isOpen={false} onClose={onClose} title="Hidden Modal">
        <span>Secret Body</span>
      </Modal>
    );
    expect(screen.queryByText('Hidden Modal')).not.toBeInTheDocument();

    rerender(
      <Modal isOpen={true} onClose={onClose} title="Visible Modal" subtitle="Sub info">
        <span>Modal Body</span>
      </Modal>
    );
    expect(screen.getByText('Visible Modal')).toBeInTheDocument();
    expect(screen.getByText('Sub info')).toBeInTheDocument();
    expect(screen.getByText('Modal Body')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('CodeExecutionPanel renders sandboxed iframe preview for HTML and CSS', () => {
    const { rerender } = render(<CodeExecutionPanel code="<h1>Hello</h1>" language="html" />);
    expect(screen.getByText(/Live HTML Sandbox Preview/i)).toBeInTheDocument();
    const iframe = screen.getByTitle('HTML/CSS Live Preview');
    expect(iframe).toHaveAttribute('sandbox', '');

    rerender(<CodeExecutionPanel code="body { color: red; }" language="css" />);
    expect(screen.getByText(/Live CSS Sandbox Preview/i)).toBeInTheDocument();
  });

  it('CodeExecutionPanel shows Run Code button and STDIN field for executable languages', () => {
    render(<CodeExecutionPanel code="console.log(1);" language="javascript" />);
    expect(screen.getByText('Code Execution Console (Judge0)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Run Code/i })).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Enter program input lines/i)).toBeInTheDocument();
  });

  it('languages catalog provides all 7 languages with accurate executable flags', () => {
    expect(LANGUAGE_LIST.length).toBe(7);
    expect(LANGUAGES.python.executable).toBe(true);
    expect(LANGUAGES.java.executable).toBe(true);
    expect(LANGUAGES.html.executable).toBe(false);
    expect(LANGUAGES.css.executable).toBe(false);
  });

  it('serverConfig validates custom server URL persistence cleanly', () => {
    expect(getCustomServerUrl()).toBe('');
    expect(getApiBaseUrl()).toBe('/api');

    setCustomServerUrl('http://192.168.1.50:5000/');
    expect(getCustomServerUrl()).toBe('http://192.168.1.50:5000');
    expect(getApiBaseUrl()).toBe('http://192.168.1.50:5000/api');
    expect(getSocketUrl()).toBe('http://192.168.1.50:5000');

    setCustomServerUrl('');
    expect(getCustomServerUrl()).toBe('');
  });
});
