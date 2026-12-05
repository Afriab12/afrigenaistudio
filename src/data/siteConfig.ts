export interface SocialLink {
  label: string;
  href: string;
}

export const siteConfig = {
  companyName: 'AfriGen AI Studio',
  tagline: 'We Build Software That Moves Businesses Forward.',
  workerUrl: 'https://afrigenaistudio.afrigenai.workers.dev/',
  founder: {
    name: 'Abdullahi Abdulraheem',
    title: 'Founder & AI Backend Engineer | Full-Stack Developer',
    organization: 'AfriGen AI Studio',
    country: 'Nigeria',
    photoUrl: '/founder.jpg',
    linkedinUrl: 'https://www.linkedin.com/in/abdullahi-abdulraheem-689ba4447',
    githubUrl: 'https://github.com/Afriab12',
    positioning:
      'I build scalable backend systems, AI-powered applications, intelligent automation workflows and custom software solutions that help businesses solve operational problems and improve efficiency.',
    expertiseTags: [
      'AI Backend Engineering',
      'Full-Stack Development',
      'LLM & RAG Pipelines',
      'Business Automation Systems',
    ],
  },
  contact: {
    email: 'Afrigenaihub@gmail.com',
    whatsappUrl: 'https://wa.me/2348028245573',
    locationLabel: 'Based in Nigeria',
  },
  socialLinks: [
    {
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/in/abdullahi-abdulraheem-689ba4447',
    },
    {
      label: 'Facebook',
      href: 'https://www.facebook.com/share/1EAV2qdYv3/',
    },
    {
      label: 'GitHub',
      href: 'https://github.com/Afriab12',
    },
    {
      label: 'WhatsApp',
      href: 'https://wa.me/2348028245573',
    },
  ] satisfies SocialLink[],
} as const;

export function buildMailtoUrl(subject: string, body: string): string {
  const params = new URLSearchParams({
    subject,
    body,
  });
  return `mailto:${siteConfig.contact.email}?${params.toString().replace(/\+/g, '%20')}`;
}

export function buildWhatsAppUrl(message: string): string {
  return `${siteConfig.contact.whatsappUrl}?text=${encodeURIComponent(message)}`;
}
