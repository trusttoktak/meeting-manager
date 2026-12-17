import { Form, Modal, theme, type FormInstance, type FormProps } from 'antd';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ApiError } from '../api/errors';
import { DialogStatus } from './DialogStatus';

interface FormDialogProps<Values extends object> {
  title: string;
  okText: string;
  form: FormInstance<Values>;
  initialValues: Values;
  children: ReactNode;
  /** Resolves when it is saved. The dialog closes then. */
  onSubmit: (values: Values) => Promise<unknown>;
  isPending: boolean;
  /** Shown above the buttons, unless it is about fields of the form */
  error: Error | null;
  /** For a form that only sends changes */
  canSave?: boolean;
  onValuesChange?: FormProps<Values>['onValuesChange'];
  /** Whether something would be lost by leaving the page */
  onDirtyChange: (isDirty: boolean) => void;
  /** Called when the dialog is gone from the screen */
  onClosed: () => void;
}

/** The messages of the API for fields that the form has */
const fieldErrors = (error: unknown, values: object) =>
  error instanceof ApiError ? error.details.filter(({ field }) => field in values) : [];

/** A form in a dialog. Opens as soon as it is rendered, and keeps what was entered when it cannot be saved. */
export function FormDialog<Values extends object>(props: FormDialogProps<Values>) {
  const { title, okText, form, initialValues, children, onSubmit, isPending, error, canSave = true, onValuesChange, onDirtyChange, onClosed } = props;
  const { token } = theme.useToken();
  const [isOpen, setIsOpen] = useState(true);
  const isSending = useRef(false);
  const values = Form.useWatch<Partial<Values> | undefined>([], form);
  const isDirty = isOpen && JSON.stringify({ ...initialValues, ...values }) !== JSON.stringify(initialValues);

  useEffect(() => {
    onDirtyChange(isDirty);
  }, [isDirty, onDirtyChange]);

  const submit = async (complete: Values) => {
    // A fast second Enter comes before the button shows that it is loading.
    if (isSending.current) return;
    isSending.current = true;
    try {
      await onSubmit(complete);
      // Stays locked while the dialog closes.
      setIsOpen(false);
    } catch (failure) {
      isSending.current = false;
      const fields = fieldErrors(failure, complete).map(({ field, message }) => ({ name: [field], errors: [message] }));
      form.setFields(fields as unknown as Parameters<typeof form.setFields>[0]);
    }
  };

  return (
    <Modal
      open={isOpen}
      title={title}
      okText={okText}
      okButtonProps={{ htmlType: 'submit', disabled: !canSave }}
      confirmLoading={isPending}
      cancelText="Close"
      cancelButtonProps={{ disabled: isPending }}
      onCancel={isPending ? undefined : () => setIsOpen(false)}
      // One click beside the dialog must not throw away a long text.
      mask={{ closable: false }}
      afterClose={onClosed}
      modalRender={(dialog) => (
        <Form
          form={form}
          layout="vertical"
          initialValues={initialValues}
          onValuesChange={onValuesChange}
          onFinish={(complete) => void submit(complete)}
          requiredMark={(label, { required }) => (
            <>
              {label}
              {required && <span aria-hidden style={{ marginInlineStart: 4, color: token.colorErrorText }}>*</span>}
            </>
          )}
        >
          {dialog}
        </Form>
      )}
    >
      {children}
      <DialogStatus error={fieldErrors(error, initialValues).length > 0 ? null : error} isPending={isPending} />
    </Modal>
  );
}
