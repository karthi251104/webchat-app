import React, { useEffect } from 'react';

const LanguageSwitcher = () => {
    useEffect(() => {
        // Check if script is already added
        if (document.getElementById('google-translate-script')) return;

        // Define the init function globally
        window.googleTranslateElementInit = () => {
            new window.google.translate.TranslateElement(
                {
                    pageLanguage: 'en',
                    includedLanguages: 'en,ta,ml', // English and Tamil
                    layout: window.google.translate.TranslateElement.InlineLayout.SIMPLE
                },
                'google_translate_element'
            );
        };

        // Create script
        const script = document.createElement('script');
        script.id = 'google-translate-script';
        script.src = '//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
        script.async = true;
        document.body.appendChild(script);
    }, []);

    return (
        <div className="language-switcher-container">
            <div id="google_translate_element"></div>
            <style>{`
        .language-switcher-container {
          position: fixed;
          bottom: 20px;
          right: 20px;
          z-index: 100;
          background: rgba(255,255,255,0.95);
          padding: 8px 12px;
          border-radius: 10px;
          box-shadow: 0 4px 12px rgba(13, 92, 61, 0.15);
          border: 2px solid var(--border-color, #e0e0e0);
        }
        /* Hide Google Bar */
        .goog-te-banner-frame { display: none !important; }
        body { top: 0px !important; }
        /* Style the gadget */
        .goog-te-gadget-simple {
          background-color: transparent !important;
          border: none !important;
          font-size: 14px !important;
        }
        .goog-te-gadget-simple .goog-te-menu-value span {
          color: #0d5c3d !important;
        }
      `}</style>
        </div>
    );
};

export default LanguageSwitcher;
