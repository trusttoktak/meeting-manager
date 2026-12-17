import { Modal } from 'antd';
import { useEffect } from 'react';
import { useBlocker, type BlockerFunction } from 'react-router';

type Navigation = Parameters<BlockerFunction>[0];

/** Asks before the user leaves a page with something that is not saved (SPEC 4), except where isFreeTo allows. */
export function LeaveGuard({ when, isFreeTo }: { when: boolean; isFreeTo?: (navigation: Navigation) => boolean }) {
  const blocker = useBlocker((navigation) => when && !isFreeTo?.(navigation));

  // Closing the tab or a refresh: the browser asks in its own words.
  useEffect(() => {
    if (!when) return;
    // An email address sends the same event when it opens the mail program, although the page stays.
    let mailOpenedAt = -Infinity;
    const onClick = ({ target, timeStamp }: MouseEvent) => {
      if (target instanceof Element && target.closest('a[href^="mailto:"]')) mailOpenedAt = timeStamp;
    };
    const ask = (event: BeforeUnloadEvent) => {
      if (event.timeStamp - mailOpenedAt > 1000) event.preventDefault();
    };
    document.addEventListener('click', onClick);
    window.addEventListener('beforeunload', ask);
    return () => {
      document.removeEventListener('click', onClick);
      window.removeEventListener('beforeunload', ask);
    };
  }, [when]);

  // Saved while this was asking: nothing would be lost any more.
  useEffect(() => {
    if (!when && blocker.state === 'blocked') blocker.reset();
  }, [when, blocker]);

  return (
    <Modal
      open={blocker.state === 'blocked'}
      title="Leave without saving?"
      okText="Leave"
      okButtonProps={{ danger: true }}
      cancelText="Stay"
      onOk={() => blocker.proceed?.()}
      onCancel={() => blocker.reset?.()}
      // Comes back at the end of the document, so above a dialog that was opened since it last asked.
      destroyOnHidden
    >
      What you entered will be lost.
    </Modal>
  );
}
