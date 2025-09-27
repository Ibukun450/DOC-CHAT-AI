"use client";



// app/pricing/page.tsx
import Header from '@/components/Header';

export default function PricingPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1 bg-gradient-to-br from-white to-indigo-50">
        <div className="max-w-4xl mx-auto px-4 py-16">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              Simple Pricing
            </h1>
            <p className="text-xl text-gray-600">
              Get started with our AI-powered PDF chat tool
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md mx-auto border border-gray-100">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                Contact for Pricing
              </h2>
              <p className="text-gray-600 mb-8">
                Reach out to us for custom pricing based on your needs. 
                We offer flexible plans for individuals and businesses.
              </p>
              
              <div className="space-y-4 mb-8">
                <div className="flex items-center justify-center text-gray-700">
                  <svg className="w-5 h-5 text-green-500 mr-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Unlimited PDF uploads
                </div>
                <div className="flex items-center justify-center text-gray-700">
                  <svg className="w-5 h-5 text-green-500 mr-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  AI-powered chat
                </div>
                <div className="flex items-center justify-center text-gray-700">
                  <svg className="w-5 h-5 text-green-500 mr-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  24/7 support
                </div>
              </div>

              <a
                href="mailto:dibukun45@gmail.com?subject=Pricing Inquiry&body=Hi, I'm interested in learning more about your pricing plans."
                className="w-full bg-indigo-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-indigo-700 transition-colors inline-block"
              >
                Contact Us for Pricing
              </a>
              
              <p className="text-sm text-gray-500 mt-4">
                Response within 24 hours
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}