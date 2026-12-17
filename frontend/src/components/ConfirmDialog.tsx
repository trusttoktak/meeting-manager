import type { UseMutationResult } from '@tanstack/react-query';
import { Modal } from 'antd';
import { useRef, useState, type ReactNode } from 'react';
import { DialogStatus } from './DialogStatus';

interface ConfirmDialogProps {
  title: string;
  children: ReactNode;
  okText: string;
  cancelText: string;
  /** The mutation that does it */
  action: UseMutationResult<unknown, Error, void>;
  /** Called when the dialog is gone from the screen */
  onClosed: () => void;
}

/** Asks before something that cannot be undone. Opens as soon as it is rendered. */
export function ConfirmDialog({ title, children, okText, cancelText, action, onClosed }: ConfirmDialogProps) {
  const [isOpen, setIsOpen] = useState(true);
  const { isPending, error, mutate } = action;
  const isSending = useRef(false);
  const close = () => setIsOpen(false);

  const confirm = () => {
    // A fast second click comes before the button shows that it is loading.
    if (isSending.current) return;
    isSending.current = true;
    mutate(undefined, {
      onSuccess: close,
      // Stays locked after a success, while the dialog closes.
      onError: () => {
        isSending.current = false;
      },
    });
  };

  return (
    <Modal
      open={isOpen}
      title={title}
      okText={okText}
      okButtonProps={{ danger: true }}
      confirmLoading={isPending}
      cancelText={cancelText}
      cancelButtonProps={{ disabled: isPending }}
      onOk={confirm}
      // Closing would hide whether it worked.
      onCancel={isPending ? undefined : close}
      afterClose={onClosed}
    >
      {children}
      <DialogStatus error={error} isPending={isPending} />
    </Modal>
  );
}
