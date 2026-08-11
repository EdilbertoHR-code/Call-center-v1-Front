import { Helmet } from 'react-helmet-async';

interface SEOProps {
  title: string; 
  description?: string; 
  keywords?: string;
  ogImage?: string; 
  noindex?: boolean; 
  url?: string;
}

export const SEO = ({ 
  title, 
  description = "Plataforma líder en agentes de voz con IA para campañas de salida.", 
  keywords = "IA, outbound, call center, automatización, agentes de voz, SaaS",
  ogImage = "https://call-center-ia-caf8b.web.app/img7.png", 
  noindex = false,
  url = typeof window !== 'undefined' ? window.location.href : "https://call-center-ia-caf8b.web.app"
}: SEOProps) => {

  return (
    <Helmet>
  
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      <link rel="canonical" href={url} />
    
     
      {noindex ? (
        <meta name="robots" content="noindex, nofollow" />
      ) : (
        <meta name="robots" content="index, follow" />
      )}
      

      <meta property="og:url" content={url} />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} /> 
      <meta property="og:image" content={ogImage} />
      
  
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />
    </Helmet>
  );
};