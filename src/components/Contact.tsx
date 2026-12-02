import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Mail,
  MapPin,
  MessageCircle,
  Send,
  UserCheck,
} from 'lucide-react';
import { serviceSelectOptions } from '../data/content';
import { buildMailtoUrl, buildWhatsAppUrl, siteConfig } from '../data/siteConfig';

interface FormValues {
  name: string;
  email: string;
  company: string;
  service: string;
  description: string;
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

const initialValues: FormValues = {
  name: '',
  email: '',
  company: '',
  service: '',
  description: '',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function Contact() {
  const [values, setValues] = useState<FormValues>(initialValues);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isReadyToSend, setIsReadyToSend] = useState(false);

  const validate = (data: FormValues): FormErrors => {
    const nextErrors: FormErrors = {};
    if (!data.name.trim()) nextErrors.name = 'Please enter your name.';
    if (!data.email.trim()) {
      nextErrors.email = 'Please enter your business email.';
    } else if (!EMAIL_PATTERN.test(data.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!data.company.trim()) nextErrors.company = 'Please enter your company name.';
    if (!data.service) nextErrors.service = 'Please select a service.';
    if (data.description.trim().length < 15) {
      nextErrors.description =
        'Please provide a brief project description (at least 15 characters).';
    }
    return nextErrors;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate(values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setIsReadyToSend(false);
      return;
    }

    setIsReadyToSend(true);
  };

  const updateField = (field: keyof FormValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (isReadyToSend) {
      setIsReadyToSend(false);
    }
  };

  const formattedMessage = [
    `Hello ${siteConfig.founder.name},`,
    '',
    `I would like to discuss a project with ${siteConfig.companyName}.`,
    '',
    `Name: ${values.name.trim()}`,
    `Business Email: ${values.email.trim()}`,
    `Company: ${values.company.trim()}`,
    `Service Required: ${values.service}`,
    '',
    'Project Description:',
    values.description.trim(),
  ].join('\n');

  const emailSubject = `Project Enquiry: ${values.service} — ${values.company.trim()}`;
  const mailtoHref = buildMailtoUrl(emailSubject, formattedMessage);
  const whatsappHref = buildWhatsAppUrl(formattedMessage);

  return (
    <section id="contact" className="bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Column: Intro & Direct Contact Details */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-mono font-semibold uppercase tracking-widest text-emerald-600">
                Contact &amp; Project Enquiries
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-navy-950">
                Discuss Your Project
              </h2>
              <p className="mt-4 text-base text-slate-secondary leading-relaxed">
                Share your operational goals, system requirements, or automation
                challenges. You will be contacting our founder directly to scope
                your project.
              </p>
            </div>

            <div className="rounded-xl border border-border-subtle bg-surface-light p-6 space-y-4">
              <h3 className="text-sm font-semibold text-navy-950">
                Direct Founder Contact
              </h3>

              <div className="space-y-3.5 text-sm text-slate-secondary">
                <div className="flex items-start gap-3">
                  <UserCheck className="h-4 w-4 text-emerald-600 mt-1 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-medium text-navy-950">
                      {siteConfig.founder.name}
                    </p>
                    <p className="text-xs text-slate-secondary mt-0.5">
                      {siteConfig.founder.title}, {siteConfig.companyName}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="h-4 w-4 text-emerald-600 mt-1 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-medium text-navy-950">Business Email</p>
                    <a
                      href={`mailto:${siteConfig.contact.email}`}
                      className="text-xs font-medium text-emerald-700 hover:underline break-all"
                    >
                      {siteConfig.contact.email}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MessageCircle className="h-4 w-4 text-emerald-600 mt-1 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-medium text-navy-950">WhatsApp</p>
                    <a
                      href={siteConfig.contact.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-emerald-700 hover:underline"
                    >
                      Chat directly on WhatsApp
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 text-emerald-600 mt-1 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-medium text-navy-950">Location</p>
                    <p className="text-xs text-slate-secondary mt-0.5">
                      {siteConfig.contact.locationLabel}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Project Enquiry Form */}
          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-2xl border border-border-subtle bg-surface-light p-6 sm:p-8 space-y-5 shadow-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="enquiry-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-navy-950 mb-1.5"
                  >
                    Name <span className="text-emerald-600">*</span>
                  </label>
                  <input
                    id="enquiry-name"
                    name="name"
                    type="text"
                    required
                    value={values.name}
                    onChange={(e) => updateField('name', e.target.value)}
                    placeholder="Your full name"
                    aria-invalid={Boolean(errors.name)}
                    className="w-full rounded-lg border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-navy-950 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                  {errors.name && (
                    <p className="mt-1.5 text-xs text-red-600">{errors.name}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="enquiry-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-navy-950 mb-1.5"
                  >
                    Business Email <span className="text-emerald-600">*</span>
                  </label>
                  <input
                    id="enquiry-email"
                    name="email"
                    type="email"
                    required
                    value={values.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="name@company.com"
                    aria-invalid={Boolean(errors.email)}
                    className="w-full rounded-lg border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-navy-950 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                  {errors.email && (
                    <p className="mt-1.5 text-xs text-red-600">{errors.email}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="enquiry-company"
                    className="block text-xs font-semibold uppercase tracking-wider text-navy-950 mb-1.5"
                  >
                    Company <span className="text-emerald-600">*</span>
                  </label>
                  <input
                    id="enquiry-company"
                    name="company"
                    type="text"
                    required
                    value={values.company}
                    onChange={(e) => updateField('company', e.target.value)}
                    placeholder="Organization name"
                    aria-invalid={Boolean(errors.company)}
                    className="w-full rounded-lg border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-navy-950 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                  {errors.company && (
                    <p className="mt-1.5 text-xs text-red-600">{errors.company}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="enquiry-service"
                    className="block text-xs font-semibold uppercase tracking-wider text-navy-950 mb-1.5"
                  >
                    Service Required <span className="text-emerald-600">*</span>
                  </label>
                  <select
                    id="enquiry-service"
                    name="service"
                    required
                    value={values.service}
                    onChange={(e) => updateField('service', e.target.value)}
                    aria-invalid={Boolean(errors.service)}
                    className="w-full rounded-lg border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-navy-950 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value="">Select a service...</option>
                    {serviceSelectOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  {errors.service && (
                    <p className="mt-1.5 text-xs text-red-600">{errors.service}</p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="enquiry-description"
                  className="block text-xs font-semibold uppercase tracking-wider text-navy-950 mb-1.5"
                >
                  Project Description <span className="text-emerald-600">*</span>
                </label>
                <textarea
                  id="enquiry-description"
                  name="description"
                  rows={4}
                  required
                  value={values.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  placeholder="Describe the workflow, software system, or business problem you want to address..."
                  aria-invalid={Boolean(errors.description)}
                  className="w-full rounded-lg border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-navy-950 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                {errors.description && (
                  <p className="mt-1.5 text-xs text-red-600">{errors.description}</p>
                )}
              </div>

              {isReadyToSend && (
                <div
                  role="status"
                  className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 space-y-4 text-sm text-navy-950"
                >
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="space-y-1">
                      <p className="font-semibold">
                        Your enquiry is ready to send directly to the founder
                      </p>
                      <p className="text-xs text-slate-secondary leading-relaxed">
                        This website does not store enquiries in a database.
                        Choose Email or WhatsApp below to open a pre-filled
                        message addressed directly to {siteConfig.founder.name}.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <a
                      href={mailtoHref}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy-950 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-600 transition-colors"
                    >
                      <Mail className="h-4 w-4" aria-hidden="true" />
                      Send via Email
                    </a>
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-navy-950 hover:bg-emerald-600 hover:text-white transition-colors"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      Send via WhatsApp
                    </a>
                  </div>
                </div>
              )}

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-slate-secondary">
                  Enquiries are sent directly to our founder via Email or
                  WhatsApp.
                </p>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy-950 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-600 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 shrink-0"
                >
                  Prepare Enquiry
                  <Send className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
