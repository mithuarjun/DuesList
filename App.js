import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  TouchableOpacity,
  Text,
  StatusBar,
  Platform,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Users, Wallet, FileText } from 'lucide-react-native';
import { Alert } from 'react-native';

// Screens
import MasterScreen from './src/screens/MasterScreen';
import FeeScreen from './src/screens/FeeScreen';
import ExamScreen from './src/screens/ExamScreen';

// Tab configuration
const TABS = [
  { key: 'master', label: 'Master', icon: Users },
  { key: 'fee', label: 'Fees', icon: Wallet },
  { key: 'exam', label: 'Exam', icon: FileText },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('master');
  const [isDirty, setIsDirty] = useState(false);
  const [pendingTab, setPendingTab] = useState(null);

  // Reference to the screen's save function
  const saveRef = React.useRef(null);

  // Inject @media print CSS on web to hide toolbar and action columns
  useEffect(() => {
    if (Platform.OS === 'web') {
      const style = document.createElement('style');
      style.textContent = `
        @media print {
          [data-testid="action-toolbar"] { display: none !important; }
          [data-testid="action-col"] { display: none !important; }
          [data-testid="bottom-tabs"] { display: none !important; }
        }
      `;
      document.head.appendChild(style);
      return () => { document.head.removeChild(style); };
    }
  }, []);

  // Render the active screen
  const renderScreen = () => {
    switch (activeTab) {
      case 'master':
        return <MasterScreen />;
      case 'fee':
        return (
          <FeeScreen 
            setIsDirty={setIsDirty} 
            onRegisterSave={(fn) => { saveRef.current = fn; }} 
          />
        );
      case 'exam':
        return <ExamScreen />;
      default:
        return <MasterScreen />;
    }
  };

  const handleTabChange = (tabKey) => {
    if (tabKey === activeTab) return;

    if (isDirty) {
      Alert.alert(
        'Unsaved Changes',
        'You have unsaved changes. Do you want to save before leaving?',
        [
          {
            text: 'Save & Continue',
            onPress: async () => {
              if (saveRef.current) {
                const success = await saveRef.current();
                if (success) {
                  setIsDirty(false);
                  setActiveTab(tabKey);
                }
              }
            },
          },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => {
              setIsDirty(false);
              setActiveTab(tabKey);
            },
          },
          {
            text: 'Cancel',
            style: 'cancel',
          },
        ]
      );
    } else {
      setActiveTab(tabKey);
    }
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" />

        {/* Active Screen */}
        <View style={styles.screenContainer}>
          {renderScreen()}
        </View>

        {/* Bottom Tab Bar */}
        <View style={styles.tabBar} testID="bottom-tabs">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            const IconComponent = tab.icon;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[styles.tabItem, isActive && styles.tabItemActive]}
                onPress={() => handleTabChange(tab.key)}
              >
                <IconComponent
                  size={22}
                  color={isActive ? '#4f46e5' : '#9ca3af'}
                />
                <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  screenContainer: {
    flex: 1,
  },
  // Bottom tab bar
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingBottom: Platform.OS === 'ios' ? 25 : 8,
    paddingTop: 8,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    marginHorizontal: 4,
    borderRadius: 12,
  },
  tabItemActive: {
    backgroundColor: '#f1f5f9',
  },
  tabLabel: {
    fontSize: 11,
    color: '#9ca3af',
    marginTop: 2,
    fontWeight: '500',
  },
  tabLabelActive: {
    color: '#4f46e5',
    fontWeight: '700',
  },
});
