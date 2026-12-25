import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import ImageUpload    from '../components/Diseases/ImageUpload';
import HeartForm      from '../components/Diseases/HeartForm';
import DiabetesForm   from '../components/Diseases/DiabetesForm';
import SymptomChecker from '../components/Diseases/SymptomChecker';
import './Diagnose.css';

const TABS = [
  { key: 'tb',        emoji: '🫁', label: 'TB'         },
  { key: 'pneumonia', emoji: '🫀', label: 'Pneumonia'  },
  { key: 'malaria',   emoji: '🔬', label: 'Malaria'    },
  { key: 'heart',     emoji: '❤️',  label: 'Heart'      },
  { key: 'diabetes',  emoji: '🩸', label: 'Diabetes'   },
  { key: 'symptom',   emoji: '💬', label: 'Symptoms'   },
];

export default function Diagnose() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState('tb');

  useEffect(() => {
    const t = searchParams.get('type');
    if (t && TABS.find(tab => tab.key === t)) setActiveTab(t);
  }, [searchParams]);

  const handleTabChange = (key) => {
    setActiveTab(key);
    setSearchParams({ type: key });
  };

  const renderModule = () => {
    switch (activeTab) {
      case 'tb':
      case 'pneumonia':
      case 'malaria':    return <ImageUpload key={activeTab} type={activeTab} />;
      case 'heart':      return <HeartForm key="heart" />;
      case 'diabetes':   return <DiabetesForm key="diabetes" />;
      case 'symptom':    return <SymptomChecker key="symptom" />;
      default:           return null;
    }
  };

  return (
    <div className="diagnose-page">
      <div className="page-title">AI Diagnosis</div>
      <p className="page-sub">Select a module and submit your data for AI-powered analysis</p>

      <div className="module-tabs">
        {TABS.map(tab => (
          <button
            key={tab.key}
            className={`module-tab ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => handleTabChange(tab.key)}
          >
            <span className="tab-emoji">{tab.emoji}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {renderModule()}
    </div>
  );
}
