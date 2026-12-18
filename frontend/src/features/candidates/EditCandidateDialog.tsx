import { Form, Input, Select } from 'antd';
import { ApiError } from '../../api/errors';
import type { Candidate, CandidateUpdateInput } from '../../api/types';
import { FormDialog } from '../../components/FormDialog';
import { EMAIL } from '../auth/rules';
import { positionLabels, positionOptions } from './labels';
import { useUpdateCandidate } from './queries';
import type { CandidateValues } from './types';

interface EditCandidateDialogProps {
  candidate: Candidate;
  onDirtyChange: (isDirty: boolean) => void;
  onClosed: () => void;
}

/** Only what the user changed */
function changesOf(values: CandidateValues, stored: CandidateValues) {
  const changes: CandidateUpdateInput = {};
  if (values.name.trim() !== stored.name) changes.name = values.name.trim();
  if (values.email.trim() !== stored.email) changes.email = values.email.trim();
  if (values.position !== stored.position) changes.position = values.position;
  return changes;
}

export function EditCandidateDialog({ candidate, onDirtyChange, onClosed }: EditCandidateDialogProps) {
  const [form] = Form.useForm<CandidateValues>();
  const { name, email, position } = candidate;
  const stored = { name, email, position };
  const values = { ...stored, ...Form.useWatch<Partial<CandidateValues> | undefined>([], form) };
  const { mutateAsync, isPending, error, reset } = useUpdateCandidate(candidate.id);
  /** Who has the email that was entered */
  const owner = error instanceof ApiError ? error.candidate : undefined;

  return (
    <FormDialog
      title="Edit Candidate"
      okText="Save Changes"
      form={form}
      initialValues={stored}
      onSubmit={(complete) => mutateAsync(changesOf(complete, stored))}
      isPending={isPending}
      error={owner ? null : error}
      canSave={Object.keys(changesOf(values, stored)).length > 0}
      onValuesChange={(changed) => {
        if ('email' in changed && owner) reset();
      }}
      onDirtyChange={onDirtyChange}
      onClosed={onClosed}
    >
      <Form.Item
        name="name"
        label="Name"
        rules={[
          { required: true, whitespace: true, message: 'Enter a name' },
          { max: 100, message: 'Use at most 100 characters.' },
        ]}
      >
        <Input autoComplete="off" />
      </Form.Item>
      <Form.Item
        name="email"
        label="Email"
        validateTrigger="onBlur"
        rules={[
          { required: true, whitespace: true, message: 'Enter an email' },
          { pattern: EMAIL, transform: (value: string) => value.trim(), message: 'Enter a valid email address' },
        ]}
        validateStatus={owner && 'error'}
        help={owner && `This email belongs to ${owner.name} (${positionLabels[owner.position]}).`}
      >
        <Input type="text" inputMode="email" autoComplete="off" maxLength={254} />
      </Form.Item>
      <Form.Item name="position" label="Position" rules={[{ required: true, message: 'Select a position' }]}>
        <Select options={positionOptions} />
      </Form.Item>
    </FormDialog>
  );
}
