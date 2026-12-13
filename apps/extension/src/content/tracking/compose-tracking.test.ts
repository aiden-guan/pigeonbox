/**
 * @vitest-environment jsdom
 */
import { DEFAULT_SETTINGS, toPublicSettings, type ExtensionSettings } from '@pigeonbox/shared';
import { describe, expect, it, vi } from 'vitest';
import {
  attachSdkComposeTracking,
  DETAILS_SYNC_DEBOUNCE_MS,
  DRAFT_READY_TIMEOUT_MS,
  getComposeSession,
  listComposeSessions,
  resetComposeSessionsForTests,
  refreshComposeTracking,
  type ComposeTrackingDeps,
} from './compose-tracking';
import { GmailComposeSendHarness } from './gmail-send-harness';
import { composeTrackingLabel, decidePresending, createTrackingSession } from './tracking-session';

const settings: ExtensionSettings = {
  ...DEFAULT_SETTINGS,
  trackingEnabled: true,
  trackOpens: true,
  trackLinks: true,
  trackerBaseUrl: 'https://track.example',
  personalApiToken: 'token',
};

function deps(overrides: Partial<ComposeTrackingDeps> = {}): ComposeTrackingDeps & { created: number; sent: Array<{ trackingId: string }>; cancelled: string[] } {
  const state = { created: 0, sent: [] as Array<{ trackingId: string }>, cancelled: [] as string[] };
  const api: ComposeTrackingDeps & typeof state = {
    ...state,
    getSettings: () => settings,
    refreshSettings: async () => undefined,
    createTracked: async () => {
      api.created += 1;
      const id = `trk_${api.created}`;
      return {
        tracking_id: id,
        pixel_url: `https://track.example/open/${id}`,
        status: 'PENDING',
        created_at: '2026-09-23T12:00:00.000Z',
        sent_at: null,
        rewritten_links: [],
      };
    },
    markSent: (patch) => {
      api.sent.push(patch);
    },
    cancelTracked: (trackingId) => {
      api.cancelled.push(trackingId);
    },
    registerLinks: async () => true,
    ...overrides,
  };
  return api;
}

describe('compose tracking sessions', () => {
  it('waits for Send, sits immediately before it inside its container, and follows a replaced toolbar', async () => {
    resetComposeSessionsForTests();
    const gmail = new GmailComposeSendHarness('reply');
    const root = gmail.element;
    root.querySelector('[data-tooltip="Send"]')!.remove();
    attachSdkComposeTracking(gmail.view(), deps());
    expect(root.querySelector('[data-gi-ui="track-toggle"]')).toBeNull();
    const toolbar = document.createElement('table');
    toolbar.innerHTML = '<tbody><tr><td><div role="group"><button aria-label="Send">Send</button><button>Schedule</button></div></td><td>Attachments</td></tr></tbody>';
    root.append(toolbar);
    const send = toolbar.querySelector('[aria-label="Send"]')!;
    await vi.waitFor(() => expect(send.previousElementSibling?.getAttribute('data-gi-ui')).toBe('track-toggle'));
    expect(toolbar.rows).toHaveLength(1);
    const replacement = toolbar.cloneNode(true) as HTMLTableElement;
    replacement.querySelector('[data-gi-ui="track-toggle"]')!.remove();
    toolbar.replaceWith(replacement);
    const replacedSend = replacement.querySelector('[aria-label="Send"]')!;
    await vi.waitFor(() => expect(replacedSend.previousElementSibling?.getAttribute('data-gi-ui')).toBe('track-toggle'));
    expect(root.querySelectorAll('[data-gi-ui="track-toggle"]')).toHaveLength(1);
    gmail.emit('destroy');
    expect(root.querySelector('[data-gi-ui="track-toggle"]')).toBeNull();
  });

  it('recovers an open draft when tracker access returns without another edit', async () => {
    resetComposeSessionsForTests();
    const gmail = new GmailComposeSendHarness('new');
    gmail.recipients = [{ emailAddress: 'a@example.com' }];
    let current = { ...settings, personalApiToken: '' };
    const tracking = deps({ getSettings: () => current });
    const id = attachSdkComposeTracking(gmail.view(), tracking);
    const label = () => gmail.element.querySelector('[data-gi-ui="track-toggle"]')?.textContent;
    await vi.waitFor(() => expect(label()).toBe('Tracking unavailable'));
    expect(tracking.created).toBe(0);
    current = settings;
    refreshComposeTracking();
    refreshComposeTracking();
    await vi.waitFor(() => expect(getComposeSession(id)?.trackingId).toBe('trk_1'));
    expect(label()).toBe('Tracking on');
    expect(tracking.created).toBe(1);
    gmail.emit('destroy');
    refreshComposeTracking();
    expect(listComposeSessions()).toHaveLength(0);
  });

  it('allows retry after a failed allocation without editing or sending', async () => {
    resetComposeSessionsForTests();
    const gmail = new GmailComposeSendHarness('new');
    gmail.recipients = [{ emailAddress: 'a@example.com' }];
    let offline = true;
    const tracking = deps();
    const create = tracking.createTracked;
    tracking.createTracked = async input => offline ? null : create(input);
    const id = attachSdkComposeTracking(gmail.view(), tracking);
    const button = gmail.element.querySelector<HTMLButtonElement>('[data-gi-ui="track-toggle"]')!;
    await vi.waitFor(() => expect(button.textContent).toBe('Tracking unavailable'));
    offline = false;
    button.click();
    const retry = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-gi-ui="track-menu"] button'))
      .find(row => row.textContent === 'Retry tracking');
    retry!.click();
    await vi.waitFor(() => expect(getComposeSession(id)?.trackingId).toBe('trk_1'));
    expect(tracking.sent).toHaveLength(0);
    gmail.emit('destroy');
  });

  it('waits for a recipient and allocates one tracker', async () => {
    resetComposeSessionsForTests();
    const gmail = new GmailComposeSendHarness('new');
    const tracking = deps();
    const id = attachSdkComposeTracking(gmail.view(), tracking);
    await vi.waitFor(() => expect(getComposeSession(id)?.state).toBe('WAITING_FOR_RECIPIENTS'));
    expect(tracking.created).toBe(0);
    gmail.recipients = [{ emailAddress: 'a@b.com' }];
    gmail.emit('recipientsChanged');
    await vi.waitFor(() => expect(getComposeSession(id)?.trackingId).toBe('trk_1'));
    gmail.subject = 'Changed';
    gmail.emit('subjectChanged');
    gmail.emit('recipientsChanged');
    await vi.waitFor(() => expect(tracking.created).toBe(1));
    expect(getComposeSession(id)?.state).toBe('WAITING_FOR_DRAFT');
  });

  it('keeps reply, forward, and a second compose on separate trackers', async () => {
    resetComposeSessionsForTests();
    const reply = new GmailComposeSendHarness('reply');
    const forward = new GmailComposeSendHarness('forward');
    reply.recipients = [{ emailAddress: 'a@b.com' }];
    forward.recipients = [{ emailAddress: 'c@d.com' }];
    reply.setDraftId('draft-reply');
    forward.setDraftId('draft-forward');
    const tracking = deps();
    const replyId = attachSdkComposeTracking(reply.view(), tracking);
    const forwardId = attachSdkComposeTracking(forward.view(), tracking);
    await vi.waitFor(() => expect(getComposeSession(replyId)?.modifierRegistered).toBe(true));
    await vi.waitFor(() => expect(getComposeSession(forwardId)?.modifierRegistered).toBe(true));
    expect(getComposeSession(replyId)?.kind).toBe('reply');
    expect(getComposeSession(forwardId)?.kind).toBe('forward');
    expect(getComposeSession(replyId)?.trackingId).not.toBe(getComposeSession(forwardId)?.trackingId);
    expect(listComposeSessions()).toHaveLength(2);
    const replySend = await reply.deliverSend('<p>Reply <a href="https://example.com/a">a</a></p>');
    const forwardSend = await forward.deliverSend('<p>FYI <a href="https://example.com/b">b</a></p>');
    expect(replySend.body).toContain(`/open/${getComposeSession(replyId)?.trackingId}`);
    expect(forwardSend.body).toContain(`/open/${getComposeSession(forwardId)?.trackingId}`);
    expect(replySend.body).not.toContain(`/open/${getComposeSession(forwardId)?.trackingId}`);
    expect(forwardSend.body).not.toContain(`/open/${getComposeSession(replyId)?.trackingId}`);
  });

  it('drops the session when the compose is discarded', async () => {
    resetComposeSessionsForTests();
    const gmail = new GmailComposeSendHarness();
    gmail.recipients = [{ emailAddress: 'a@b.com' }];
    const tracking = deps();
    const id = attachSdkComposeTracking(gmail.view(), tracking);
    await vi.waitFor(() => expect(getComposeSession(id)?.trackingId).toBe('trk_1'));
    gmail.emit('destroy');
    expect(getComposeSession(id)).toBeUndefined();
    expect(tracking.cancelled).toEqual(['trk_1']);
  });

  it('does not mark the modifier registered when Gmail has no draft id', async () => {
    resetComposeSessionsForTests();
    const gmail = new GmailComposeSendHarness();
    gmail.recipients = [{ emailAddress: 'a@b.com' }];
    gmail.failNextRegistrations(1);
    gmail.setDraftId('draft-1');
    const id = attachSdkComposeTracking(gmail.view(), deps());
    await vi.waitFor(() => expect(getComposeSession(id)?.trackingId).toBe('trk_1'));
    expect(getComposeSession(id)?.modifierRegistered).toBe(false);
    expect(gmail.modifierCount()).toBe(0);
    gmail.emit('draftSaved');
    await vi.waitFor(() => expect(getComposeSession(id)?.modifierRegistered).toBe(true));
    expect(getComposeSession(id)?.gmailDraftId).toBe('draft-1');
  });
});

describe('gmail send interception', () => {
  it('injects the tracking pixel into the final outbound Gmail send payload', async () => {
    resetComposeSessionsForTests();
    const gmail = new GmailComposeSendHarness();
    gmail.subject = 'Tracking proof 9f3a';
    gmail.recipients = [{ emailAddress: 'person@example.com' }];
    gmail.cc = [{ emailAddress: 'other@example.com' }];
    gmail.setDraftId('msg-a:draft_9f3a');
    const body = gmail.view().getBodyElement();
    const before = body?.innerHTML || '';
    const tracking = deps();
    const id = attachSdkComposeTracking(gmail.view(), tracking);
    await vi.waitFor(() => expect(getComposeSession(id)?.modifierRegistered).toBe(true));
    expect(body?.innerHTML).toBe(before);
    expect(document.documentElement.innerHTML).not.toContain('/open/trk_');

    let cancelled = false;
    gmail.emit('presending', {
      cancel: () => {
        cancelled = true;
      },
    });
    expect(cancelled).toBe(false);

    const outbound = '<div>Hello <a href="https://example.com/docs">docs</a><img src="https://cdn.example/a.png"></div>';
    const payload = await gmail.deliverSend(outbound, false);
    expect(payload.invoked).toBe(true);
    expect(payload.body).toContain('https://track.example/open/trk_1');
    expect(payload.body.match(/\/open\/trk_1/g)).toHaveLength(1);
    expect(payload.body).toContain('https://track.example/c/');
    expect(payload.body).not.toContain('href="https://example.com/docs"');
    expect(payload.body).toContain('https://cdn.example/a.png');
    expect(payload.body).toContain('Hello');
    expect(body?.innerHTML).toBe(before);
    expect(getComposeSession(id)?.modifierInvocationCount).toBe(1);
    expect(getComposeSession(id)?.modifierSawPixel).toBe(true);

    const again = await gmail.deliverSend(payload.body, false);
    expect(again.body.match(/\/open\/trk_1/g)).toHaveLength(1);

    gmail.emit('sent', {
      getMessageID: async () => 'msg-f:sent-1',
      getThreadID: async () => 'thread-f:thread-1',
    });
    await vi.waitFor(() => expect(tracking.sent).toHaveLength(2));
    expect(tracking.sent[1]).toMatchObject({
      trackingId: 'trk_1',
      status: 'SENT',
      gmail_message_id: 'sent-1',
      gmail_thread_id: 'thread-1',
      recipients: ['person@example.com', 'other@example.com'],
    });
    expect(tracking.sent[0]?.sent_at).toEqual(expect.any(String));
  });

  it('leaves a true plain-text body unchanged', async () => {
    resetComposeSessionsForTests();
    const gmail = new GmailComposeSendHarness();
    gmail.recipients = [{ emailAddress: 'a@b.com' }];
    gmail.setDraftId('draft-plain');
    const id = attachSdkComposeTracking(gmail.view(), deps());
    await vi.waitFor(() => expect(getComposeSession(id)?.modifierRegistered).toBe(true));
    const payload = await gmail.deliverSend('Hi <there>', true);
    expect(payload.invoked).toBe(true);
    expect(payload.body).toBe('Hi <there>');
    expect(payload.body).not.toContain('/open/');
    expect(getComposeSession(id)?.lastError).toMatch(/Plain-text/);
  });

  it('registers after the draft appears and does not cancel a ready send', async () => {
    resetComposeSessionsForTests();
    const gmail = new GmailComposeSendHarness();
    gmail.recipients = [{ emailAddress: 'a@b.com' }];
    const id = attachSdkComposeTracking(gmail.view(), deps());
    await vi.waitFor(() => expect(getComposeSession(id)?.trackingId).toBe('trk_1'));
    expect(getComposeSession(id)?.modifierRegistered).toBe(false);
    const early = await gmail.deliverSend('<p>Hi</p>');
    expect(early.invoked).toBe(false);
    expect(early.body).toBe('<p>Hi</p>');
    gmail.setDraftId('draft-later');
    gmail.emit('draftSaved');
    await vi.waitFor(() => expect(getComposeSession(id)?.modifierRegistered).toBe(true));
    const payload = await gmail.deliverSend('<p>Hi</p>');
    expect(payload.invoked).toBe(true);
    expect(payload.body).toContain('/open/trk_1');
  });

  it('cancels send once to bind the modifier, then lets the retried send through', async () => {
    resetComposeSessionsForTests();
    const gmail = new GmailComposeSendHarness();
    gmail.recipients = [{ emailAddress: 'a@b.com' }];
    const id = attachSdkComposeTracking(gmail.view(), deps());
    await vi.waitFor(() => expect(getComposeSession(id)?.trackingId).toBe('trk_1'));
    const cancels: boolean[] = [];
    gmail.emit('presending', {
      cancel: () => {
        cancels.push(true);
      },
    });
    expect(cancels).toEqual([true]);
    expect(gmail.sendCalls).toBe(0);
    gmail.setDraftId('draft-recover');
    await vi.waitFor(() => expect(gmail.sendCalls).toBe(1));
    expect(getComposeSession(id)?.modifierRegistered).toBe(true);
    expect(cancels).toEqual([true]);
    const payload = await gmail.deliverSend('<p>Recovered</p>');
    expect(payload.body).toContain('/open/trk_1');
  });

  it('sends without a pixel when the draft id never appears', async () => {
    resetComposeSessionsForTests();
    vi.useFakeTimers();
    try {
      const gmail = new GmailComposeSendHarness();
      gmail.recipients = [{ emailAddress: 'a@b.com' }];
      const id = attachSdkComposeTracking(gmail.view(), deps());
      await vi.advanceTimersByTimeAsync(0);
      expect(getComposeSession(id)?.trackingId).toBe('trk_1');
      gmail.emit('presending', { cancel: () => undefined });
      await vi.advanceTimersByTimeAsync(DRAFT_READY_TIMEOUT_MS + 50);
      expect(gmail.sendCalls).toBe(1);
      expect(getComposeSession(id)?.modifierRegistered).toBe(false);
      expect(getComposeSession(id)?.lastError).toMatch(/without a pixel/);
      const payload = await gmail.deliverSend('<p>Untracked</p>');
      expect(payload.invoked).toBe(false);
      expect(payload.body).toBe('<p>Untracked</p>');
    } finally {
      vi.useRealTimers();
      resetComposeSessionsForTests();
    }
  });

  it('does not rebind the modifier when the draft id changes after registration', async () => {
    resetComposeSessionsForTests();
    const gmail = new GmailComposeSendHarness();
    gmail.recipients = [{ emailAddress: 'a@b.com' }];
    gmail.setDraftId('draft-first');
    const id = attachSdkComposeTracking(gmail.view(), deps());
    await vi.waitFor(() => expect(getComposeSession(id)?.modifierRegistered).toBe(true));
    expect(gmail.modifierCount()).toBe(1);
    gmail.setDraftId('draft-second');
    gmail.emit('draftSaved');
    await vi.waitFor(() => expect(getComposeSession(id)?.lastError).toMatch(/Draft id changed/));
    expect(gmail.modifierCount()).toBe(1);
    expect(getComposeSession(id)?.gmailDraftId).toBe('draft-first');
    const payload = await gmail.deliverSend('<p>Moved</p>');
    expect(payload.invoked).toBe(false);
    expect(payload.body).toBe('<p>Moved</p>');
  });

  it('does not loop when presending recovery calls send', () => {
    const session = createTrackingSession({
      composeSessionId: 'c1',
      kind: 'new',
      trackOpens: true,
      trackLinks: true,
    });
    expect(decidePresending(session, true)).toBe('recover');
    session.sendRecoveryAttempted = true;
    expect(decidePresending(session, true)).toBe('allow');
    session.sendRecoveryAttempted = false;
    session.modifierRegistered = true;
    session.trackingId = 'trk_1';
    session.pixelUrl = 'https://track.example/open/trk_1';
    expect(decidePresending(session, true)).toBe('allow');
  });

  it('works with PublicExtensionSettings without secrets exposed', async () => {
    resetComposeSessionsForTests();
    const gmail = new GmailComposeSendHarness('new');
    const fullSettings: ExtensionSettings = {
      ...DEFAULT_SETTINGS,
      trackingEnabled: true,
      trackOpens: true,
      trackLinks: true,
      trackerBaseUrl: 'https://track.example',
      personalApiToken: 'super-secret-token',
      aiApiKey: 'super-secret-ai-key',
    };
    const publicSettings = toPublicSettings(fullSettings);
    // Ensure secrets are not present
    expect((publicSettings as Record<string, unknown>).personalApiToken).toBeUndefined();
    expect((publicSettings as Record<string, unknown>).aiApiKey).toBeUndefined();
    expect(publicSettings.hasPersonalApiToken).toBe(true);

    const tracking = deps({
      getSettings: () => publicSettings,
    });
    const id = attachSdkComposeTracking(gmail.view(), tracking);
    gmail.recipients = [{ emailAddress: 'recipient@example.com' }];
    gmail.emit('recipientsChanged');
    await vi.waitFor(() => expect(getComposeSession(id)?.trackingId).toBe('trk_1'));
    expect(tracking.created).toBe(1);
  });
});

describe('click tracking at send time', () => {
  async function ready(tracking: ReturnType<typeof deps>) {
    resetComposeSessionsForTests();
    const gmail = new GmailComposeSendHarness();
    gmail.recipients = [{ emailAddress: 'a@b.com' }];
    gmail.setDraftId('draft-links');
    const id = attachSdkComposeTracking(gmail.view(), tracking);
    await vi.waitFor(() => expect(getComposeSession(id)?.modifierRegistered).toBe(true));
    await vi.waitFor(() => expect(getComposeSession(id)?.trackingId).toBe('trk_1'));
    return { gmail, id };
  }

  it('registers decoded destinations once and keeps a second pass identical', async () => {
    const registered: Array<Array<{ click_id: string; url: string }>> = [];
    const tracking = deps({ registerLinks: async (update) => (registered.push(update.links), true) });
    const { gmail, id } = await ready(tracking);
    const html = '<p>Hi</p><a href="https://example.com/r?a=1&amp;b=2">r</a><a href="mailto:x@y.com">m</a>';
    const first = await gmail.deliverSend(html);
    const second = await gmail.deliverSend(html);
    expect(second.body).toBe(first.body);
    expect(registered).toHaveLength(1);
    expect(registered[0]).toEqual([{ click_id: expect.stringMatching(/^clk_[0-9a-f]{16}$/), url: 'https://example.com/r?a=1&b=2' }]);
    expect(first.body.match(/\/open\/trk_1/g)).toHaveLength(1);
    expect(first.body).toContain(`https://track.example/c/${registered[0]![0]!.click_id}`);
    expect(first.body).toContain('mailto:x@y.com');
    gmail.emit('sent', { getMessageID: async () => 'm1', getThreadID: async () => 't1' });
    await vi.waitFor(() => expect(tracking.sent).toHaveLength(2));
    expect(tracking.sent[0]).toMatchObject({ trackingId: 'trk_1', links: registered[0] });
    expect(getComposeSession(id)?.state).toBe('SENT');
  });

  it('sends links untracked, with the pixel, when the tracker does not confirm them', async () => {
    const tracking = deps({ registerLinks: async () => false });
    const { gmail, id } = await ready(tracking);
    const out = await gmail.deliverSend('<p>Hi</p><a href="https://example.com/doc">doc</a>');
    expect(out.body).toContain('href="https://example.com/doc"');
    expect(out.body).not.toContain('/c/clk_');
    expect(out.body.match(/\/open\/trk_1/g)).toHaveLength(1);
    expect(getComposeSession(id)?.lastError).toMatch(/without click tracking/);
    gmail.emit('sent', { getMessageID: async () => 'm1', getThreadID: async () => 't1' });
    await vi.waitFor(() => expect(tracking.sent).toHaveLength(2));
    expect(tracking.sent[0]).toMatchObject({ links: [] });
  });

  it('does not wait on the tracker when a message has no links or link tracking is off', async () => {
    const registerLinks = vi.fn(async () => true);
    const { gmail } = await ready(deps({ registerLinks }));
    const out = await gmail.deliverSend('<p>No links here</p>');
    expect(out.body).toContain('/open/trk_1');
    expect(registerLinks).not.toHaveBeenCalled();
  });
});

describe('compose tracking label', () => {
  const on = { enabled: true, configured: true };
  const session = (patch: Partial<ReturnType<typeof createTrackingSession>> = {}) => ({
    ...createTrackingSession({ composeSessionId: 'c1', kind: 'new', trackOpens: true, trackLinks: true }),
    ...patch,
  });

  it('only shows preparing while the tracker is being allocated', () => {
    expect(composeTrackingLabel({ ...on, session: session({ state: 'ALLOCATING' }) }).tone).toBe('preparing');
    expect(composeTrackingLabel({ ...on, session: session({ state: 'WAITING_FOR_RECIPIENTS' }) })).toEqual({ label: 'Tracking on', tone: 'ready' });
    expect(composeTrackingLabel({
      ...on,
      session: session({ state: 'WAITING_FOR_DRAFT', trackingId: 'trk_1', pixelUrl: 'https://track.example/open/trk_1' }),
    })).toEqual({ label: 'Tracking on', tone: 'ready' });
  });

  it('shows ready once the modifier is bound', () => {
    expect(composeTrackingLabel({
      ...on,
      session: session({ state: 'MODIFIER_REGISTERED', modifierRegistered: true, trackingId: 'trk_1', pixelUrl: 'https://track.example/open/trk_1' }),
    })).toEqual({ label: 'Tracking ready', tone: 'ready' });
  });

  it('does not stay preparing after a failed allocation or with tracking switched off', () => {
    expect(composeTrackingLabel({ ...on, session: session({ state: 'FAILED', modifierRegistered: true }) }).tone).toBe('unavailable');
    expect(composeTrackingLabel({ ...on, session: session({ trackOpens: false, trackLinks: false }) })).toEqual({ label: 'Tracking off', tone: 'disabled' });
  });
});

describe('recipient changes after the tracker exists', () => {
  it.each(['before sent', 'during ID lookup'])('preserves final send details when Gmail tears down the composer %s', async (timing) => {
    resetComposeSessionsForTests();
    const delivered: unknown[] = [];
    const tracking = deps({ onSent: (info) => delivered.push(info) });
    const gmail = new GmailComposeSendHarness('new');
    gmail.recipients = [{ emailAddress: 'original@example.com' }];
    gmail.setDraftId('draft-final');
    const id = attachSdkComposeTracking(gmail.view(), tracking);
    await vi.waitFor(() => expect(getComposeSession(id)?.trackingId).toBe('trk_1'));
    gmail.recipients = [{ emailAddress: 'final@example.com' }];
    gmail.cc = [{ emailAddress: 'cc@example.com' }];
    gmail.subject = 'Final subject';
    gmail.emit('presending');
    await gmail.deliverSend('<p>Final body</p>');
    const teardown = () => { gmail.recipients = []; gmail.cc = []; gmail.subject = ''; gmail.element.replaceChildren(); };
    if (timing === 'before sent') teardown();
    gmail.emit('sent', {
      getThreadID: async () => { if (timing === 'during ID lookup') teardown(); return 't1'; },
      getMessageID: async () => 'm1',
    });
    await vi.waitFor(() => expect(tracking.sent).toHaveLength(2));
    expect(tracking.sent[0]).toMatchObject({ subject: 'Final subject', sender: 'me@example.com', recipients: ['final@example.com', 'cc@example.com'] });
    expect(delivered).toEqual([{ subject: 'Final subject', recipients: ['final@example.com', 'cc@example.com'], bodyText: 'Hi' }]);
  });

  it('updates the tracker with the new recipients once edits settle', async () => {
    resetComposeSessionsForTests();
    const updates: Array<{ trackingId: string; subject: string; recipients: string[] }> = [];
    const tracking = deps({ updateTracked: async (update) => { updates.push(update); return true; } });
    const gmail = new GmailComposeSendHarness('new');
    gmail.recipients = [{ emailAddress: 'a@b.com' }];
    gmail.setDraftId('draft-already-sent');
    const id = attachSdkComposeTracking(gmail.view(), tracking);
    await vi.waitFor(() => expect(getComposeSession(id)?.trackingId).toBe('trk_1'));
    await new Promise((resolve) => setTimeout(resolve, DETAILS_SYNC_DEBOUNCE_MS + 50));
    expect(updates).toHaveLength(0);

    gmail.recipients = [{ emailAddress: 'a@b.com' }, { emailAddress: 'C@D.com' }];
    gmail.emit('recipientsChanged');
    gmail.recipients = [{ emailAddress: 'c@d.com' }, { emailAddress: 'e@f.com' }];
    gmail.emit('recipientsChanged');
    await vi.waitFor(() => expect(updates).toHaveLength(1), { timeout: DETAILS_SYNC_DEBOUNCE_MS * 3 });
    expect(updates[0]).toMatchObject({ trackingId: 'trk_1', subject: 'Hello', recipients: ['c@d.com', 'e@f.com'] });
    expect(tracking.created).toBe(1);

    gmail.emit('recipientsChanged');
    await new Promise((resolve) => setTimeout(resolve, DETAILS_SYNC_DEBOUNCE_MS + 50));
    expect(updates).toHaveLength(1);
  });

  it('does not update the tracker after the message is sent', async () => {
    resetComposeSessionsForTests();
    const updates: unknown[] = [];
    const tracking = deps({ updateTracked: async (update) => { updates.push(update); return true; } });
    const gmail = new GmailComposeSendHarness('new');
    gmail.recipients = [{ emailAddress: 'a@b.com' }];
    gmail.setDraftId('draft-sent');
    const id = attachSdkComposeTracking(gmail.view(), tracking);
    await vi.waitFor(() => expect(getComposeSession(id)?.trackingId).toBe('trk_1'));
    gmail.recipients = [{ emailAddress: 'x@y.com' }];
    gmail.emit('recipientsChanged');
    await gmail.deliverSend('<p>Sent body</p>');
    gmail.emit('sent', { getMessageID: async () => 'm1', getThreadID: async () => 't1' });
    await new Promise((resolve) => setTimeout(resolve, DETAILS_SYNC_DEBOUNCE_MS + 50));
    expect(updates).toHaveLength(0);
    expect(tracking.sent[0]).toMatchObject({ trackingId: 'trk_1', recipients: ['x@y.com'] });
  });
});

describe('send receipt reliability', () => {
  it('records delivery immediately even when Gmail never resolves either ID', async () => {
    resetComposeSessionsForTests();
    const gmail = new GmailComposeSendHarness(); gmail.recipients = [{ emailAddress: 'a@b.com' }]; gmail.setDraftId('draft-stalled');
    const tracking = deps();
    const id = attachSdkComposeTracking(gmail.view(), tracking);
    await vi.waitFor(() => expect(getComposeSession(id)?.modifierRegistered).toBe(true));
    await gmail.deliverSend('<p>Sent</p>');
    vi.useFakeTimers();
    try {
      gmail.emit('sent', { getThreadID: () => new Promise(() => {}), getMessageID: () => new Promise(() => {}) });
      expect(tracking.sent).toHaveLength(1);
      expect(tracking.sent[0]).toMatchObject({ trackingId: 'trk_1', status: 'SENT' });
      gmail.emit('destroy');
      await vi.advanceTimersByTimeAsync(10_001);
      expect(tracking.sent).toHaveLength(1);
    } finally { vi.useRealTimers(); resetComposeSessionsForTests(); }
  });

  it.each(['plain', 'no modifier'])('does not label a delivered message tracked after a %s send', async kind => {
    resetComposeSessionsForTests();
    const gmail = new GmailComposeSendHarness(); gmail.recipients = [{ emailAddress: 'a@b.com' }];
    if (kind === 'plain') gmail.setDraftId('draft-plain');
    const tracking = deps(); const id = attachSdkComposeTracking(gmail.view(), tracking);
    await vi.waitFor(() => expect(getComposeSession(id)?.trackingId).toBe('trk_1'));
    await gmail.deliverSend('Sent without a pixel', kind === 'plain');
    gmail.emit('sent', { getThreadID: async () => 'thread1' });
    expect(tracking.sent).toEqual([]);
    expect(tracking.cancelled).toEqual(['trk_1']);
  });

  it('recognizes confirmed links on a second links-only modifier pass', async () => {
    resetComposeSessionsForTests();
    const gmail = new GmailComposeSendHarness(); gmail.recipients = [{ emailAddress: 'a@b.com' }]; gmail.setDraftId('draft-links-only');
    const tracking = deps({ getSettings: () => ({ ...settings, trackOpens: false }) });
    const id = attachSdkComposeTracking(gmail.view(), tracking);
    await vi.waitFor(() => expect(getComposeSession(id)?.modifierRegistered).toBe(true));
    const first = await gmail.deliverSend('<a href="https://example.com">Link</a>');
    await gmail.deliverSend(first.body);
    gmail.emit('sent', { getThreadID: async () => 'thread1' });
    expect(tracking.sent[0]).toMatchObject({ status: 'SENT', links: [expect.objectContaining({ url: 'https://example.com' })] });
    expect(tracking.cancelled).toEqual([]);
  });
});

describe('replies never carry an earlier message\'s pixel', () => {
  const quote = (id: string) => `<p>Following up</p><div class="gmail_quote"><blockquote>Scope<img src="https://ci3.googleusercontent.com/meips/x=s0-d-e1-ft#https://track.example/open/${id}" width="1" height="1"></blockquote></div>`;

  it('strips the quoted pixel from a reply sent with tracking switched off for it', async () => {
    resetComposeSessionsForTests();
    const gmail = new GmailComposeSendHarness('reply');
    gmail.recipients = [{ emailAddress: 'a@b.com' }, { emailAddress: 'c@d.com' }];
    gmail.setDraftId('draft-untracked');
    const tracking = deps({ getSettings: () => ({ ...settings, trackingEnabled: false }) });
    const id = attachSdkComposeTracking(gmail.view(), tracking);
    await vi.waitFor(() => expect(getComposeSession(id)?.modifierRegistered).toBe(true));
    const sent = await gmail.deliverSend(quote('trk_original'));
    expect(sent.invoked).toBe(true);
    expect(sent.body).not.toContain('trk_original');
    expect(sent.body).toContain('Following up');
    expect(tracking.created).toBe(0);
  });

  it('holds an untracked reply once for the modifier, and never a new message', () => {
    const reply = createTrackingSession({ composeSessionId: 'r', kind: 'reply', trackOpens: false, trackLinks: false });
    expect(decidePresending(reply, false)).toBe('recover');
    reply.sendRecoveryAttempted = true;
    expect(decidePresending(reply, false)).toBe('allow');
    const ready = createTrackingSession({ composeSessionId: 'r2', kind: 'forward', trackOpens: false, trackLinks: false });
    ready.modifierRegistered = true;
    expect(decidePresending(ready, false)).toBe('allow');
    expect(decidePresending(createTrackingSession({ composeSessionId: 'n', kind: 'new', trackOpens: false, trackLinks: false }), false)).toBe('allow');
  });

  it('keeps a compose\'s own tracking choice when recipients change before the tracker exists', async () => {
    resetComposeSessionsForTests();
    const gmail = new GmailComposeSendHarness('reply');
    const tracking = deps();
    const id = attachSdkComposeTracking(gmail.view(), tracking);
    await vi.waitFor(() => expect(getComposeSession(id)?.state).toBe('WAITING_FOR_RECIPIENTS'));
    gmail.element.querySelector<HTMLButtonElement>('[data-gi-ui="track-toggle"]')?.click();
    for (const box of document.querySelectorAll<HTMLInputElement>('[data-gi-ui="track-menu"] input')) {
      box.checked = false;
      box.dispatchEvent(new Event('change'));
    }
    expect(getComposeSession(id)?.trackingChosen).toBe(true);
    gmail.recipients = [{ emailAddress: 'a@b.com' }];
    gmail.emit('recipientsChanged');
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(getComposeSession(id)?.trackOpens).toBe(false);
    expect(tracking.created).toBe(0);
    document.querySelector('[data-gi-ui="track-menu"]')?.remove();
  });
});
