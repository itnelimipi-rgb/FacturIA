import {ChevronDown} from 'lucide-react';
import {CLIENT_FIELDS, FIELD_ERRORS, normalizeField, type ClientData, type ClientField} from '../../lib/demo/chat';
import {REGIMES} from '../../lib/demo/script';

const labels: Record<ClientField, string> = {rfc: 'RFC del cliente', postalCode: 'Código postal', regime: 'Régimen fiscal'};
const hints: Record<ClientField, string> = {rfc: '12 o 13 caracteres. Ej. XXXX000000XXX', postalCode: '5 dígitos', regime: 'Está en su constancia de situación fiscal.'};
const regimeCodes = ['601', '603', '626'];

export function ClientFields({id, data, errors = [], onChange, onBlur, required = false}: {
  id: string;
  data: ClientData;
  errors?: ClientField[];
  onChange: (field: ClientField, value: string) => void;
  onBlur?: (field: ClientField) => void;
  required?: boolean;
}) {
  return (
    <div className="fiscal-fields">
      {CLIENT_FIELDS.map(field => {
        const fieldId = `${id}-${field}`;
        const invalid = errors.includes(field);
        const controlProps = {
          id: fieldId, value: data[field], required, className: 'control',
          'aria-invalid': invalid || undefined, 'aria-describedby': `${fieldId}-hint`,
          onBlur: () => onBlur?.(field),
          onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onChange(field, normalizeField(field, event.target.value)),
        };
        return (
          <div className={field === 'rfc' ? 'field fiscal-rfc' : 'field'} key={field}>
            <label htmlFor={fieldId}>{labels[field]}</label>
            {field === 'regime'
              ? <span className="select-wrap"><select {...controlProps}><option value="">Elige uno</option>{REGIMES.map((regime, index) => <option key={regime} value={regime}>{regimeCodes[index]} · {regime}</option>)}</select><ChevronDown aria-hidden="true" /></span>
              : <input {...controlProps} inputMode={field === 'postalCode' ? 'numeric' : 'text'} autoCapitalize={field === 'rfc' ? 'characters' : undefined} spellCheck={false} maxLength={field === 'rfc' ? 13 : 5} />}
            <small id={`${fieldId}-hint`} className={invalid ? 'error' : undefined}>{invalid ? FIELD_ERRORS[field] : hints[field]}</small>
          </div>
        );
      })}
    </div>
  );
}
