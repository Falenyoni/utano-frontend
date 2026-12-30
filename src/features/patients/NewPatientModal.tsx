import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from 'react-router'
import { patientSchema, type PatientFormValues } from './patientSchema'
import { useCreatePatient } from './useCreatePatient'
import { useMedicalAids } from '@/features/medicalAids/useMedicalAids'
import { COUNTRIES } from '@/shared/constants/countries'
import { OccupationCombobox } from '@/shared/components/OccupationCombobox'
import { inputClass, labelClass } from '@/shared/constants/formStyles'
import { ModalBackdrop } from '@/shared/components/ModalBackdrop'

const BLOOD_GROUPS = ['APositive', 'ANegative', 'BPositive', 'BNegative', 'ABPositive', 'ABNegative', 'OPositive', 'ONegative']
const BLOOD_GROUP_LABELS: Record<string, string> = {
  APositive: 'A+', ANegative: 'A-', BPositive: 'B+', BNegative: 'B-',
  ABPositive: 'AB+', ABNegative: 'AB-', OPositive: 'O+', ONegative: 'O-',
}

export function NewPatientModal() {
  const navigate = useNavigate()
  const createPatient = useCreatePatient()
  const { data: medicalAids } = useMedicalAids()

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = useForm<PatientFormValues>({
    resolver: zodResolver(patientSchema),
    defaultValues: { address: { country: 'Zimbabwe' }, identifierType: 'NationalId' },
  })

  const identifierType = watch('identifierType')

  function onSubmit(values: PatientFormValues) {
    createPatient.mutate(values, {
      onSuccess: () => navigate('/patients'),
    })
  }

  const errorClass = 'utano-field-error text-xs text-red-600 dark:text-red-400 mt-1'

  return (
    <ModalBackdrop onClose={() => navigate('/patients')} maxWidth="2xl">
      <div className="utano-capture-heading"><h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Register patient</h2><p className="text-sm utano-subtle">Fields marked with an asterisk are required.</p></div>

      <form onSubmit={handleSubmit(onSubmit)} className="utano-capture-form space-y-5">
        <section className="utano-capture-section bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Personal Details</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="patient-firstName" className={labelClass}>First Name <span className="utano-required" aria-hidden="true">*</span></label>
              <input id="patient-firstName" aria-required="true" aria-invalid={Boolean(errors.firstName)} aria-describedby={errors.firstName ? 'patient-firstName-error' : undefined} {...register('firstName')} className={inputClass} />
              {errors.firstName && <p id="patient-firstName-error" className={errorClass}>{errors.firstName.message}</p>}
            </div>

            <div>
              <label htmlFor="patient-lastName" className={labelClass}>Last Name <span className="utano-required" aria-hidden="true">*</span></label>
              <input id="patient-lastName" aria-required="true" aria-invalid={Boolean(errors.lastName)} aria-describedby={errors.lastName ? 'patient-lastName-error' : undefined} {...register('lastName')} className={inputClass} />
              {errors.lastName && <p id="patient-lastName-error" className={errorClass}>{errors.lastName.message}</p>}
            </div>

            <div>
              <label htmlFor="patient-middleName" className={labelClass}>Middle Name</label>
              <input id="patient-middleName" {...register('middleName')} className={inputClass} />
            </div>

            <div>
              <label htmlFor="patient-dateOfBirth" className={labelClass}>Date of Birth <span className="utano-required" aria-hidden="true">*</span></label>
              <input type="date" id="patient-dateOfBirth" aria-required="true" aria-invalid={Boolean(errors.dateOfBirth)} aria-describedby={errors.dateOfBirth ? 'patient-dateOfBirth-error' : undefined} {...register('dateOfBirth')} className={inputClass} />
              {errors.dateOfBirth && <p id="patient-dateOfBirth-error" className={errorClass}>{errors.dateOfBirth.message}</p>}
            </div>

            <div>
              <label htmlFor="patient-gender" className={labelClass}>Gender <span className="utano-required" aria-hidden="true">*</span></label>
              <select id="patient-gender" aria-required="true" aria-invalid={Boolean(errors.gender)} aria-describedby={errors.gender ? 'patient-gender-error' : undefined} {...register('gender')} className={inputClass}>
                <option value="">Select...</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
              {errors.gender && <p id="patient-gender-error" className={errorClass}>{errors.gender.message}</p>}
            </div>

            <div>
              <label htmlFor="patient-identifierType" className={labelClass}>Identifier Type <span className="utano-required" aria-hidden="true">*</span></label>
              <select id="patient-identifierType" aria-required="true" {...register('identifierType')} className={inputClass}>
                <option value="NationalId">National ID</option>
                <option value="Passport">Passport</option>
                <option value="Pending">Pending (none available yet)</option>
              </select>
            </div>

            <div>
              <label htmlFor="patient-identifierValue" className={labelClass}>
                {identifierType === 'Passport' ? 'Passport Number' : 'National ID Number'}
                {identifierType !== 'Pending' && <span className="utano-required" aria-hidden="true"> *</span>}
              </label>
              <input
                id="patient-identifierValue" aria-required={identifierType !== 'Pending'} aria-invalid={Boolean(errors.identifierValue)} aria-describedby={errors.identifierValue ? 'patient-identifierValue-error' : undefined}
                {...register('identifierValue')}
                disabled={identifierType === 'Pending'}
                className={`${inputClass} disabled:opacity-50 disabled:cursor-not-allowed`}
                placeholder={identifierType === 'Pending' ? 'Not required' : undefined}
              />
              {errors.identifierValue && <p id="patient-identifierValue-error" className={errorClass}>{errors.identifierValue.message}</p>}
            </div>

            <div>
              <label htmlFor="patient-occupation" className={labelClass}>Occupation</label>
              <Controller
                name="occupation"
                control={control}
                render={({ field }) => (
                  <OccupationCombobox
                    id="patient-occupation"
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    className={inputClass}
                  />
                )}
              />
            </div>
          </div>
        </section>

        <section className="utano-capture-section bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Contact</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="patient-contact-phoneNumber" className={labelClass}>Phone Number <span className="utano-required" aria-hidden="true">*</span></label>
              <input id="patient-contact-phoneNumber" aria-required="true" aria-invalid={Boolean(errors.contact?.phoneNumber)} aria-describedby={errors.contact?.phoneNumber ? 'patient-contact-phoneNumber-error' : undefined} {...register('contact.phoneNumber')} className={inputClass} />
              {errors.contact?.phoneNumber && (
                <p id="patient-contact-phoneNumber-error" className={errorClass}>{errors.contact.phoneNumber.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="patient-contact-email" className={labelClass}>Email</label>
              <input id="patient-contact-email" aria-invalid={Boolean(errors.contact?.email)} aria-describedby={errors.contact?.email ? 'patient-contact-email-error' : undefined} {...register('contact.email')} className={inputClass} />
              {errors.contact?.email && <p id="patient-contact-email-error" className={errorClass}>{errors.contact.email.message}</p>}
            </div>
          </div>
        </section>

        <section className="utano-capture-section bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Address</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="patient-address-street" className={labelClass}>Street <span className="utano-required" aria-hidden="true">*</span></label>
              <input id="patient-address-street" aria-required="true" aria-invalid={Boolean(errors.address?.street)} aria-describedby={errors.address?.street ? 'patient-address-street-error' : undefined} {...register('address.street')} className={inputClass} />
              {errors.address?.street && <p id="patient-address-street-error" className={errorClass}>{errors.address.street.message}</p>}
            </div>

            <div>
              <label htmlFor="patient-address-suburb" className={labelClass}>Suburb</label>
              <input id="patient-address-suburb" {...register('address.suburb')} className={inputClass} />
            </div>

            <div>
              <label htmlFor="patient-address-city" className={labelClass}>City <span className="utano-required" aria-hidden="true">*</span></label>
              <input id="patient-address-city" aria-required="true" aria-invalid={Boolean(errors.address?.city)} aria-describedby={errors.address?.city ? 'patient-address-city-error' : undefined} {...register('address.city')} className={inputClass} />
              {errors.address?.city && <p id="patient-address-city-error" className={errorClass}>{errors.address.city.message}</p>}
            </div>

            <div>
              <label htmlFor="patient-address-country" className={labelClass}>Country <span className="utano-required" aria-hidden="true">*</span></label>
              <select id="patient-address-country" aria-required="true" aria-invalid={Boolean(errors.address?.country)} aria-describedby={errors.address?.country ? 'patient-address-country-error' : undefined} {...register('address.country')} className={inputClass}>
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              {errors.address?.country && <p id="patient-address-country-error" className={errorClass}>{errors.address.country.message}</p>}
            </div>
          </div>
        </section>

        <section className="utano-capture-section bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Medical Aid (optional)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="patient-medicalAidId" className={labelClass}>Scheme</label>
              <select id="patient-medicalAidId" {...register('medicalAidId')} className={inputClass}>
                <option value="">None</option>
                {medicalAids?.filter((a) => a.isActive).map((aid) => (
                  <option key={aid.id} value={aid.id}>{aid.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="patient-medicalAidNumber" className={labelClass}>Membership Number</label>
              <input id="patient-medicalAidNumber" {...register('medicalAidNumber')} placeholder="e.g. PSM123456" className={inputClass} />
            </div>
          </div>
        </section>

        <section className="utano-capture-section bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Medical History (optional)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="patient-bloodGroup" className={labelClass}>Blood Group</label>
              <select id="patient-bloodGroup" {...register('bloodGroup')} className={inputClass}>
                <option value="">Unknown</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>{BLOOD_GROUP_LABELS[bg]}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="patient-allergies" className={labelClass}>Allergies</label>
            <textarea
              id="patient-allergies" {...register('allergies')}
              rows={2}
              placeholder="e.g. Penicillin, Aspirin"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="patient-chronicConditions" className={labelClass}>Chronic Conditions</label>
            <textarea
              id="patient-chronicConditions" {...register('chronicConditions')}
              rows={2}
              placeholder="e.g. Hypertension, Diabetes Type 2"
              className={inputClass}
            />
          </div>
        </section>

        {createPatient.isError && (
          <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm rounded-md px-3 py-2">
            Failed to register patient. Please try again.
          </div>
        )}

        <div className="utano-capture-actions flex flex-col-reverse sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => navigate('/patients')}
            className="w-full sm:w-auto border border-gray-300 dark:border-gray-700 rounded-md px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={createPatient.isPending}
            className="w-full sm:w-auto utano-primary text-white rounded-md px-4 py-2 text-sm font-medium utano-primary-hover disabled:opacity-50"
          >
            {createPatient.isPending ? 'Saving...' : 'Register Patient'}
          </button>
        </div>
      </form>
    </ModalBackdrop>
  )
}
