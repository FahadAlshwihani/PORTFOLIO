import resumeFile from '../assets/Resume/Fahad_Alshwihani_Full-stack.pdf';

export const openToOpportunities = true;
export const portfolioOrigin = 'https://fyaa.io';
export const awsCredentialUrl = 'https://www.credly.com/badges/6fcb1d2a-1bcd-4651-af5c-09f3a75eb7de/public_url';
export const resume = { href: resumeFile, filename: 'Fahad_Alshwihani_Full-stack.pdf' };
export const professionalLinks = {
  github: 'https://github.com/FahadAlshwihani',
  linkedin: 'https://www.linkedin.com/in/fahad-alshwihani/',
  whatsapp: 'https://wa.me/966509739309',
};

export const projectInquiryUrl = message => `${professionalLinks.whatsapp}?text=${encodeURIComponent(message)}`;
