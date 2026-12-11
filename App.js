import React, { useEffect, useMemo, useState } from 'react';
import {
  SafeAreaView, StatusBar, View, Text, TextInput,
  TouchableOpacity, ScrollView, StyleSheet, Alert,
  ActivityIndicator
} from 'react-native';
import * as SecureStore from 'expo-secure-store';

const API_URL = 'http://192.168.1.175:4000/api';
const TOKEN_KEY = 'authToken';

const C = {
  bg: '#F8F5FF',
  purple: '#713ED0',
  purple2: '#8A5BE0',
  lavender: '#EEE7FF',
  dark: '#302747',
  muted: '#9189A0',
  white: '#FFFFFF',
  green: '#239B75',
  red: '#E45F72',
  line: '#F0ECF7'
};

const categories = [
  { name: 'Food', icon: '🍔' },
  { name: 'Transportation', icon: '🚕' },
  { name: 'Shopping', icon: '🛍️' },
  { name: 'Bills', icon: '🧾' },
  { name: 'Entertainment', icon: '🎮' },
  { name: 'Education', icon: '📚' },
  { name: 'Health', icon: '💊' },
  { name: 'Others', icon: '•••' }
];

const money = n => '₱' + Number(n || 0).toLocaleString('en-PH', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const getDateLabel = dateValue => {
  if (!dateValue) return 'Today';

  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return 'Today';

  const today = new Date();
  if (date.toDateString() === today.toDateString()) return 'Today';

  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';

  return date.toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric'
  });
};

const mapTransaction = item => {
  const itemCategory = item.category || 'Others';

  return {
    id: String(item._id || item.id || Date.now()),
    title: item.title || 'Untitled transaction',
    category: itemCategory,
    amount: Number(item.amount || 0),
    date: getDateLabel(item.date || item.createdAt),
    type: itemCategory.toLowerCase() === 'income' ? 'Income' : 'Expense'
  };
};

async function readResponse(response) {
  const text = await response.text();

  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Error('Invalid response from server.');
  }
}

function Header({ title, back = false, go }) {
  return (
    <View style={styles.header}>
      {back ? (
        <TouchableOpacity onPress={() => go('Dashboard')} style={styles.back}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.logo}>
          <Text style={styles.logoText}>₱</Text>
        </View>
      )}
      <Text style={styles.headerTitle}>{title}</Text>
      {!back && (
        <TouchableOpacity onPress={() => go('Profile')}>
          <Text style={styles.gear}>⚙</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

function BottomNav({ screen, go }) {
  return (
    <View style={styles.bottomNav}>
      {[
        ['Dashboard', '⌂', 'Home'],
        ['Transactions', '▤', 'History'],
        ['Add Expense', '＋', ''],
        ['Analytics', '▥', 'Analytics'],
        ['Profile', '♙', 'Profile']
      ].map(([target, icon, label]) => (
        <TouchableOpacity
          key={target}
          style={target === 'Add Expense' ? styles.addNav : styles.navItem}
          onPress={() => go(target)}
        >
          <Text style={
            target === 'Add Expense'
              ? styles.addNavText
              : [styles.navIcon, screen === target && styles.activeText]
          }>
            {icon}
          </Text>
          {!!label && (
            <Text style={[styles.navLabel, screen === target && styles.activeText]}>
              {label}
            </Text>
          )}
        </TouchableOpacity>
      ))}
    </View>
  );
}

function Page({ children, nav = true, screen, go }) {
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
      <ScrollView contentContainerStyle={styles.page}>{children}</ScrollView>
      {nav && <BottomNav screen={screen} go={go} />}
    </SafeAreaView>
  );
}

function Section({ children, action, onPress }) {
  return (
    <View style={styles.sectionHead}>
      <Text style={styles.sectionTitle}>{children}</Text>
      {action && <Text style={styles.link} onPress={onPress}>{action}</Text>}
    </View>
  );
}

function TransactionRow({ item }) {
  return (
    <View style={styles.transactionRow}>
      <View style={styles.transactionIcon}>
        <Text style={{ fontSize: 20 }}>
          {item.type === 'Income'
            ? '💰'
            : (categories.find(c => c.name === item.category)?.icon || '💜')}
        </Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.transactionTitle}>{item.title}</Text>
        <Text style={styles.mutedSmall}>
          {item.category} • {item.date}
        </Text>
      </View>
      <Text style={[
        styles.transactionAmount,
        { color: item.type === 'Income' ? C.green : C.red }
      ]}>
        {item.type === 'Income' ? '+' : '-'}{money(item.amount)}
      </Text>
    </View>
  );
}

function Welcome({ app }) {
  const { go } = app;
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
      <Header title="Expense Tracker" go={go} />
      <View style={styles.welcome}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>YOUR MONEY, MADE SIMPLE</Text>
        </View>
        <View style={styles.walletArea}>
          <Text style={styles.sparkle}>✦</Text>
          <Text style={styles.wallet}>👛</Text>
          <Text style={styles.coin}>🪙</Text>
        </View>
        <Text style={styles.welcomeTitle}>Small steps.</Text>
        <Text style={styles.welcomeTitle}>Bigger possibilities.</Text>
        <Text style={styles.welcomePurple}>Track. Plan. Save.</Text>
        <Text style={styles.welcomeSub}>
          Make room for what matters.{"\n"}
          Take control of your everyday spending.
        </Text>
        <TouchableOpacity style={styles.primary} onPress={() => go('Register')}>
          <Text style={styles.primaryText}>Get Started   →</Text>
        </TouchableOpacity>
        <Text style={styles.authFooter}>
          Already have an account?{' '}
          <Text style={styles.link} onPress={() => go('Login')}>Log In</Text>
        </Text>
      </View>
    </SafeAreaView>
  );
}

function Auth({ app, registerMode = false }) {
  const {
    go, name, setName, email, setEmail, password, setPassword,
    loading, login, registerAccount
  } = app;
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
      <ScrollView contentContainerStyle={styles.authPage}>
        <TouchableOpacity onPress={() => go('Welcome')} style={styles.back}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.authTitle}>
          {registerMode ? 'Create Account' : 'Welcome Back'}
        </Text>
        <Text style={styles.authSub}>
          {registerMode
            ? 'Create your account to get started.'
            : 'Your next money milestone starts here.'}
        </Text>
        {registerMode && (
          <>
            <Text style={styles.label}>Full name</Text>
            <TextInput
              style={styles.input}
              placeholder="Your name"
              value={name}
              onChangeText={setName}
            />
          </>
        )}
        <Text style={styles.label}>Email address</Text>
        <TextInput
          style={styles.input}
          placeholder="example@email.com"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
        {!registerMode && (
          <View style={styles.remember}>
            <Text style={styles.mutedSmall}>☑ Remember Me</Text>
            <Text
              style={styles.link}
              onPress={() => Alert.alert(
                'Password recovery',
                'Password recovery is not connected to the backend yet.'
              )}
            >
              Forgot Password?
            </Text>
          </View>
        )}
        <TouchableOpacity
          style={[styles.primary, { marginTop: 28 }]}
          onPress={registerMode ? registerAccount : login}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color={C.white} />
            : <Text style={styles.primaryText}>
                {registerMode ? 'Create Account' : 'Login'}
              </Text>
          }
        </TouchableOpacity>
        <Text style={styles.authFooter}>
          {registerMode ? 'Already have an account? ' : "Don't have an account? "}
          <Text
            style={styles.link}
            onPress={() => go(registerMode ? 'Login' : 'Register')}
          >
            {registerMode ? 'Log In' : 'Sign Up'}
          </Text>
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Dashboard({ app }) {
  const { go, name, expenses, spentRatio, transactions } = app;
  return (
    <Page screen={app.screen} go={go}>
      <Header title={`Hello, ${name || 'User'}!`} go={go} />
      <Text style={styles.mutedSmall}>Let's make your money count today.</Text>
      <View style={styles.heroCard}>
        <Text style={styles.heroLabel}>TOTAL EXPENSES</Text>
        <Text style={styles.heroAmount}>{money(expenses)}</Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progress, { width: `${spentRatio * 100}%` }]} />
        </View>
        <View style={styles.spaceBetween}>
          <Text style={styles.heroFoot}>Monthly budget</Text>
          <Text style={styles.heroFoot}>{Math.round(spentRatio * 100)}% used</Text>
        </View>
      </View>
      <Section>Quick Actions</Section>
      <View style={styles.quickRow}>
        {[
          ['＋', 'Add Expense', 'Add Expense'],
          ['▣', 'My Budget', 'Budget'],
          ['▥', 'Analytics', 'Analytics']
        ].map(([icon, label, target]) => (
          <TouchableOpacity
            key={label}
            style={styles.quickCard}
            onPress={() => go(target)}
          >
            <Text style={styles.quickIcon}>{icon}</Text>
            <Text style={styles.quickLabel}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Section action="See All" onPress={() => go('Transactions')}>
        Recent Transactions
      </Section>
      <View style={styles.card}>
        {transactions.length
          ? transactions.slice(0, 4).map(item => (
              <TransactionRow key={item.id} item={item} />
            ))
          : <Text style={styles.empty}>No transactions yet.</Text>
        }
      </View>
      <Section action="View" onPress={() => go('Categories')}>
        Spending Categories
      </Section>
      <View style={styles.categoryGrid}>
        {categories.slice(0, 4).map(c => (
          <View key={c.name} style={styles.categoryCard}>
            <Text style={styles.categoryEmoji}>{c.icon}</Text>
            <Text style={styles.categoryName}>{c.name}</Text>
          </View>
        ))}
      </View>
    </Page>
  );
}

function AddExpense({ app }) {
  const {
    go, type, setType, category, setCategory, amount, setAmount,
    title, setTitle, loading, add
  } = app;
  return (
    <Page nav={false} screen={app.screen} go={go}>
      <Header title="Add Expense" back go={go} />
      <Text style={styles.mutedSmall}>
        Save the little things. See the big picture.
      </Text>
      <View style={styles.card}>
        <Text style={styles.label}>Transaction type</Text>
        <View style={styles.pills}>
          {['Expense', 'Income'].map(value => (
            <TouchableOpacity
              key={value}
              onPress={() => {
                setType(value);
                setCategory(value === 'Income' ? 'Income' : 'Food');
              }}
              style={[styles.pill, type === value && styles.pillActive]}
            >
              <Text style={[
                styles.pillText,
                type === value && styles.pillTextActive
              ]}>{value}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.label}>Amount</Text>
        <TextInput
          style={styles.amountInput}
          placeholder="₱ 0.00"
          keyboardType="decimal-pad"
          value={amount}
          onChangeText={setAmount}
        />
        <Text style={styles.label}>Category</Text>
        <View style={styles.categoryGrid}>
          {(type === 'Income'
            ? [{ name: 'Income', icon: '💰' }]
            : categories
          ).map(item => (
            <TouchableOpacity
              key={item.name}
              style={[
                styles.categoryCard,
                category === item.name && styles.categorySelected
              ]}
              onPress={() => setCategory(item.name)}
            >
              <Text style={styles.categoryEmoji}>{item.icon}</Text>
              <Text style={styles.categoryName}>{item.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.label}>Description</Text>
        <TextInput
          style={styles.input}
          placeholder="What was it for?"
          value={title}
          onChangeText={setTitle}
        />
        <TouchableOpacity style={styles.primary} onPress={add} disabled={loading}>
          {loading
            ? <ActivityIndicator color={C.white} />
            : <Text style={styles.primaryText}>Save Transaction</Text>
          }
        </TouchableOpacity>
      </View>
    </Page>
  );
}

function Transactions({ app }) {
  const { go, transactions, search, setSearch, filter, setFilter } = app;
  const filtered = transactions.filter(item =>
    item.title.toLowerCase().includes(search.toLowerCase()) &&
    (filter === 'All' || item.type === filter)
  );
  return (
    <Page screen={app.screen} go={go}>
      <Header title="Transaction History" go={go} />
      <Text style={styles.mutedSmall}>
        A little clarity in every movement.
      </Text>
      <TextInput
        style={styles.input}
        placeholder="⌕  Search transactions"
        value={search}
        onChangeText={setSearch}
      />
      <View style={styles.pills}>
        {['All', 'Expense', 'Income'].map(value => (
          <TouchableOpacity
            key={value}
            onPress={() => setFilter(value)}
            style={[styles.pill, filter === value && styles.pillActive]}
          >
            <Text style={[
              styles.pillText,
              filter === value && styles.pillTextActive
            ]}>{value}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.card}>
        {filtered.length
          ? filtered.map(item => <TransactionRow key={item.id} item={item} />)
          : <Text style={styles.empty}>No matching transactions.</Text>
        }
      </View>
      <TouchableOpacity style={styles.primary} onPress={() => go('Add Expense')}>
        <Text style={styles.primaryText}>＋ Add Transaction</Text>
      </TouchableOpacity>
    </Page>
  );
}

function Analytics({ app }) {
  const { go, transactions, selectedPeriod, setSelectedPeriod, expenses, income } = app;
  const categoryTotals = categories.map(item => ({
    ...item,
    total: transactions
      .filter(t => t.type === 'Expense' && t.category === item.name)
      .reduce((sum, itemTransaction) => sum + itemTransaction.amount, 0)
  })).filter(item => item.total > 0).sort((a, b) => b.total - a.total);
  const max = Math.max(...categoryTotals.map(item => item.total), 1);
  return (
    <Page screen={app.screen} go={go}>
      <Header title="Analytics" go={go} />
      <Text style={styles.mutedSmall}>Know where your money goes.</Text>
      <View style={styles.pills}>
        {['Weekly', 'Monthly', 'Yearly'].map(value => (
          <TouchableOpacity
            key={value}
            style={[styles.pill, selectedPeriod === value && styles.pillActive]}
            onPress={() => setSelectedPeriod(value)}
          >
            <Text style={[
              styles.pillText,
              selectedPeriod === value && styles.pillTextActive
            ]}>{value}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.card}>
        <Text style={styles.mutedSmall}>{selectedPeriod} expenses</Text>
        <Text style={styles.bigNumber}>{money(expenses)}</Text>
        <Text style={styles.greenText}>Income recorded: {money(income)}</Text>
        <Text style={styles.mutedSmall}>
          Totals shown are based on all currently loaded transactions.
        </Text>
      </View>
      <Section>Top Categories</Section>
      <View style={styles.card}>
        {categoryTotals.length
          ? categoryTotals.map(item => (
              <View key={item.name} style={styles.categorySummary}>
                <View style={styles.spaceBetween}>
                  <Text style={styles.transactionTitle}>
                    {item.icon}  {item.name}
                  </Text>
                  <Text style={styles.transactionTitle}>{money(item.total)}</Text>
                </View>
                <View style={styles.progressTrack}>
                  <View style={[
                    styles.progress,
                    { width: `${item.total / max * 100}%` }
                  ]} />
                </View>
              </View>
            ))
          : <Text style={styles.empty}>
              Add expenses to see your analytics.
            </Text>
        }
      </View>
    </Page>
  );
}

function Budget({ app }) {
  const { go, budget, expenses, spentRatio, remaining, setBudgetDraft } = app;
  return (
    <Page screen={app.screen} go={go}>
      <Header title="My Budget" go={go} />
      <Text style={styles.mutedSmall}>
        A plan today. More freedom tomorrow.
      </Text>
      <View style={styles.card}>
        <Text style={styles.mutedSmall}>MONTHLY BUDGET</Text>
        <Text style={styles.bigNumber}>{money(budget)}</Text>
        <View style={styles.budgetCircle}>
          <Text style={styles.budgetPercent}>{Math.round(spentRatio * 100)}%</Text>
          <Text style={styles.mutedSmall}>of budget used</Text>
        </View>
        <View style={styles.spaceBetween}>
          <Text style={styles.mutedSmall}>Total spent</Text>
          <Text style={styles.transactionTitle}>{money(expenses)}</Text>
        </View>
        <View style={styles.spaceBetween}>
          <Text style={styles.mutedSmall}>Remaining balance</Text>
          <Text style={styles.greenText}>{money(remaining)}</Text>
        </View>
      </View>
      <View style={styles.heroCard}>
        <Text style={styles.heroLabel}>REMAINING BALANCE</Text>
        <Text style={styles.heroAmount}>{money(remaining)}</Text>
      </View>
      <TouchableOpacity
        style={styles.primary}
        onPress={() => {
          setBudgetDraft(budget);
          go('Edit Budget');
        }}
      >
        <Text style={styles.primaryText}>Update Budget</Text>
      </TouchableOpacity>
    </Page>
  );
}

function EditBudget({ app }) {
  const { go, budgetDraft, setBudgetDraft, saveBudget } = app;
  return (
    <Page nav={false} screen={app.screen} go={go}>
      <Header title="Update Budget" back go={go} />
      <View style={styles.card}>
        <Text style={styles.label}>Monthly budget amount</Text>
        <TextInput
          style={styles.amountInput}
          value={budgetDraft}
          onChangeText={setBudgetDraft}
          keyboardType="decimal-pad"
          placeholder="Enter budget"
        />
        <TouchableOpacity style={styles.primary} onPress={saveBudget}>
          <Text style={styles.primaryText}>Save Budget</Text>
        </TouchableOpacity>
      </View>
    </Page>
  );
}

function Categories({ app }) {
  const { go, setCategory, setFilter } = app;
  return (
    <Page screen={app.screen} go={go}>
      <Header title="Categories" go={go} />
      <Text style={styles.mutedSmall}>Organize your spending.</Text>
      <View style={styles.categoryGrid}>
        {categories.map(item => (
          <TouchableOpacity
            key={item.name}
            style={styles.categoryCard}
            onPress={() => {
              setCategory(item.name);
              setFilter('Expense');
              go('Transactions');
            }}
          >
            <Text style={styles.categoryEmoji}>{item.icon}</Text>
            <Text style={styles.categoryName}>{item.name}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </Page>
  );
}

function Profile({ app }) {
  const { go, name, email, logout } = app;
  return (
    <Page screen={app.screen} go={go}>
      <Header title="My Profile" go={go} />
      <View style={styles.profileAvatar}>
        <Text style={styles.avatarText}>{(name[0] || 'U').toUpperCase()}</Text>
      </View>
      <Text style={styles.profileName}>{name || 'User'}</Text>
      <Text style={styles.mutedSmall}>{email || 'No email added'}</Text>
      <View style={styles.card}>
        {['Personal Information', 'My Budget', 'Categories', 'App Settings'].map((value, index) => (
          <TouchableOpacity
            key={value}
            style={styles.profileRow}
            onPress={() => {
              if (index === 0) go('Edit Profile');
              else if (index === 1) go('Budget');
              else if (index === 2) go('Categories');
              else Alert.alert('App Settings', 'No settings options are connected yet.');
            }}
          >
            <Text style={styles.transactionTitle}>
              {['♙', '▣', '▦', '⚙'][index]}   {value}
            </Text>
            <Text style={styles.link}>›</Text>
          </TouchableOpacity>
        ))}
      </View>
      <TouchableOpacity style={styles.outlineButton} onPress={() => logout()}>
        <Text style={styles.link}>Log Out</Text>
      </TouchableOpacity>
    </Page>
  );
}

function EditProfile({ app }) {
  const { go, name, setName, email, setEmail } = app;
  return (
    <Page nav={false} screen={app.screen} go={go}>
      <Header title="Personal Information" back go={go} />
      <View style={styles.card}>
        <Text style={styles.label}>Name</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} />
        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TouchableOpacity
          style={styles.primary}
          onPress={() => {
            go('Profile');
            Alert.alert(
              'Saved locally',
              'These profile changes are only shown on this device. Backend profile update is not connected.'
            );
          }}
        >
          <Text style={styles.primaryText}>Save Changes</Text>
        </TouchableOpacity>
      </View>
    </Page>
  );
}

export default function App() {
  const [screen, setScreen] = useState('Welcome');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [transactions, setTransactions] = useState([]);
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Food');
  const [type, setType] = useState('Expense');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [budget, setBudget] = useState('20000');
  const [budgetDraft, setBudgetDraft] = useState('20000');
  const [selectedPeriod, setSelectedPeriod] = useState('Monthly');
  const [sessionChecking, setSessionChecking] = useState(true);

  const go = next => setScreen(next);

  const expenses = useMemo(
    () => transactions
      .filter(t => t.type === 'Expense')
      .reduce((sum, t) => sum + t.amount, 0),
    [transactions]
  );

  const income = useMemo(
    () => transactions
      .filter(t => t.type === 'Income')
      .reduce((sum, t) => sum + t.amount, 0),
    [transactions]
  );

  const spentRatio = Number(budget) > 0
    ? Math.min(expenses / Number(budget), 1)
    : 0;

  const remaining = Math.max(Number(budget) - expenses, 0);

  // Load transactions from the backend.
  const loadTransactions = async authToken => {
    const response = await fetch(`${API_URL}/expenses`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${authToken}`,
        'Content-Type': 'application/json'
      }
    });

    const data = await readResponse(response);

    if (response.status === 401) {
      throw new Error('Your session has expired. Please log in again.');
    }

    if (!response.ok) {
      throw new Error(data.message || 'Unable to load transactions.');
    }

    const list = Array.isArray(data)
      ? data
      : data.expenses || data.transactions || [];

    setTransactions(list.map(mapTransaction));
  };

  // Restore saved login session when the app opens.
  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      try {
        const savedToken = await SecureStore.getItemAsync(TOKEN_KEY);

        if (!savedToken) return;

        const response = await fetch(`${API_URL}/expenses`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${savedToken}`,
            'Content-Type': 'application/json'
          }
        });

        const data = await readResponse(response);

        if (!response.ok) {
          await SecureStore.deleteItemAsync(TOKEN_KEY);
          return;
        }

        const list = Array.isArray(data)
          ? data
          : data.expenses || data.transactions || [];

        if (active) {
          setToken(savedToken);
          setTransactions(list.map(mapTransaction));
          go('Dashboard');
        }
      } catch (error) {
        console.log('Session restore:', error.message);
      } finally {
        if (active) setSessionChecking(false);
      }
    };

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  const login = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Required', 'Enter your email and password.');
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password
        })
      });

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(data.message || 'Login failed.');
      }

      if (!data.token) {
        throw new Error('The server did not return an authentication token.');
      }

      await SecureStore.setItemAsync(TOKEN_KEY, data.token);

      setToken(data.token);
      setName(data.user?.name || 'User');
      setEmail(data.user?.email || email.trim().toLowerCase());

      await loadTransactions(data.token);

      go('Dashboard');
      Alert.alert('Success', 'Login successful!');
    } catch (error) {
      Alert.alert('Login Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const registerAccount = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      Alert.alert('Required', 'Complete all fields.');
      return;
    }

    if (password.length < 8) {
      Alert.alert('Invalid Password', 'Password must be at least 8 characters.');
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password
        })
      });

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(data.message || 'Registration failed.');
      }

      Alert.alert(
        'Registration Successful',
        'Your account has been created. Please log in.',
        [{
          text: 'OK',
          onPress: () => {
            setPassword('');
            go('Login');
          }
        }]
      );
    } catch (error) {
      Alert.alert('Registration Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const add = async () => {
    const value = Number(amount);

    if (!title.trim() || !amount.trim() ||
        !Number.isFinite(value) || value <= 0) {
      Alert.alert('Check details', 'Enter a description and a valid amount.');
      return;
    }

    if (!token) {
      Alert.alert('Login Required', 'Please log in first.');
      return;
    }

    try {
      setLoading(true);

      const savedCategory = type === 'Income' ? 'Income' : category;

      const response = await fetch(`${API_URL}/expenses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: title.trim(),
          amount: value,
          category: savedCategory,
          date: new Date().toISOString()
        })
      });

      const data = await readResponse(response);

      if (response.status === 401) {
        await logout(false);
        throw new Error('Your session expired. Please log in again.');
      }

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save transaction.');
      }

      const saved = data.expense || data;

      setTransactions(old => [
        mapTransaction({
          ...saved,
          title: saved.title || title.trim(),
          amount: saved.amount ?? value,
          category: saved.category || savedCategory,
          date: saved.date || new Date().toISOString()
        }),
        ...old
      ]);

      setTitle('');
      setAmount('');
      setType('Expense');
      setCategory('Food');

      go('Transactions');
      Alert.alert('Saved', 'Your transaction was saved successfully.');
    } catch (error) {
      Alert.alert('Save Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const logout = async (showMessage = true) => {
    try {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
    } catch (error) {
      console.log('Secure storage logout:', error.message);
    }

    setToken('');
    setTransactions([]);
    setEmail('');
    setPassword('');
    setName('');
    setSearch('');
    setFilter('All');
    go('Welcome');

    if (showMessage) {
      Alert.alert('Logged Out', 'You have been logged out.');
    }
  };

  const saveBudget = () => {
    const value = Number(budgetDraft);

    if (!Number.isFinite(value) || value <= 0) {
      Alert.alert('Invalid budget', 'Enter a valid budget.');
      return;
    }

    setBudget(String(value));
    go('Budget');
    Alert.alert('Saved', 'Budget updated on this device.');
  };

  const app = {
    screen, go, name, setName, email, setEmail, password, setPassword,
    transactions, setTransactions, token, loading, amount, setAmount,
    title, setTitle, category, setCategory, type, setType, search, setSearch,
    filter, setFilter, budget, setBudget, budgetDraft, setBudgetDraft,
    selectedPeriod, setSelectedPeriod, expenses, income, spentRatio, remaining,
    login, registerAccount, add, logout, saveBudget
  };

  if (sessionChecking) {
    return (
      <SafeAreaView style={[styles.container, styles.center]}>
        <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
        <ActivityIndicator size="large" color={C.purple} />
        <Text style={styles.mutedSmall}>Checking your session...</Text>
      </SafeAreaView>
    );
  }

  switch (screen) {
    case 'Welcome': return <Welcome app={app} />;
    case 'Login': return <Auth app={app} />;
    case 'Register': return <Auth app={app} registerMode />;
    case 'Dashboard': return <Dashboard app={app} />;
    case 'Add Expense': return <AddExpense app={app} />;
    case 'Transactions': return <Transactions app={app} />;
    case 'Analytics': return <Analytics app={app} />;
    case 'Budget': return <Budget app={app} />;
    case 'Edit Budget': return <EditBudget app={app} />;
    case 'Categories': return <Categories app={app} />;
    case 'Profile': return <Profile app={app} />;
    case 'Edit Profile': return <EditProfile app={app} />;
    default: return <Welcome app={app} />;
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  center: { alignItems: 'center', justifyContent: 'center', gap: 12 },
  page: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28 },
  header: {
    flexDirection: 'row', alignItems: 'center',
    marginBottom: 18, minHeight: 42
  },
  logo: {
    width: 36, height: 36, borderRadius: 11,
    backgroundColor: C.purple, alignItems: 'center', justifyContent: 'center'
  },
  logoText: { color: C.white, fontSize: 23, fontWeight: 'bold' },
  headerTitle: {
    color: C.dark, fontSize: 19, fontWeight: 'bold',
    flex: 1, marginLeft: 10
  },
  gear: { color: C.purple, fontSize: 23, paddingHorizontal: 5 },
  back: {
    width: 36, height: 36, borderRadius: 12,
    backgroundColor: C.white, alignItems: 'center',
    justifyContent: 'center', marginRight: 10
  },
  backText: { fontSize: 30, color: C.dark, lineHeight: 33 },
  welcome: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: 24, paddingBottom: 24
  },
  tag: {
    backgroundColor: C.lavender, paddingHorizontal: 22,
    paddingVertical: 10, borderRadius: 24, marginBottom: 26
  },
  tagText: {
    color: C.purple, fontSize: 11,
    fontWeight: 'bold', letterSpacing: 1
  },
  walletArea: {
    height: 190, width: '100%', alignItems: 'center',
    justifyContent: 'center', marginBottom: 12
  },
  wallet: { fontSize: 105 },
  sparkle: {
    position: 'absolute', left: 35, top: 45,
    color: C.purple2, fontSize: 32
  },
  coin: { position: 'absolute', right: 45, bottom: 30, fontSize: 35 },
  welcomeTitle: {
    color: C.dark, fontSize: 27,
    fontWeight: 'bold', textAlign: 'center'
  },
  welcomePurple: {
    color: C.purple, fontSize: 20,
    fontWeight: 'bold', marginTop: 20
  },
  welcomeSub: {
    color: C.muted, textAlign: 'center',
    lineHeight: 23, marginTop: 24, marginBottom: 34, fontSize: 13
  },
  primary: {
    backgroundColor: C.purple, borderRadius: 15,
    minHeight: 54, alignItems: 'center',
    justifyContent: 'center', paddingHorizontal: 18, marginTop: 14
  },
  primaryText: { color: C.white, fontSize: 16, fontWeight: 'bold' },
  authFooter: { color: C.muted, textAlign: 'center', marginTop: 24, fontSize: 13 },
  link: { color: C.purple, fontWeight: 'bold' },
  authPage: { padding: 24, flexGrow: 1, justifyContent: 'center' },
  authTitle: { fontSize: 29, color: C.dark, fontWeight: 'bold', marginTop: 30 },
  authSub: { color: C.muted, marginTop: 8, marginBottom: 32 },
  label: { color: C.dark, fontWeight: '600', marginTop: 18, marginBottom: 9, fontSize: 13 },
  input: {
    backgroundColor: C.white, borderRadius: 13,
    paddingHorizontal: 15, paddingVertical: 15,
    color: C.dark, borderWidth: 1, borderColor: C.line, fontSize: 14
  },
  amountInput: {
    backgroundColor: C.white, borderRadius: 15,
    padding: 19, color: C.purple, fontSize: 27,
    fontWeight: 'bold', borderWidth: 1, borderColor: C.line
  },
  remember: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18 },
  mutedSmall: { color: C.muted, fontSize: 12 },
  heroCard: {
    backgroundColor: C.purple, borderRadius: 22,
    padding: 22, marginTop: 22, marginBottom: 25
  },
  heroLabel: { color: '#E5D9FF', fontSize: 11, fontWeight: 'bold', letterSpacing: 1 },
  heroAmount: { color: C.white, fontSize: 30, fontWeight: 'bold', marginVertical: 13 },
  progressTrack: {
    height: 8, borderRadius: 8, backgroundColor: '#E9E1F7',
    overflow: 'hidden', marginTop: 12, marginBottom: 8
  },
  progress: { height: 8, backgroundColor: C.purple2, borderRadius: 8 },
  spaceBetween: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginTop: 10
  },
  heroFoot: { color: '#E9DFFF', fontSize: 11 },
  sectionHead: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginTop: 13, marginBottom: 13
  },
  sectionTitle: { color: C.dark, fontSize: 17, fontWeight: 'bold' },
  quickRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 22 },
  quickCard: {
    backgroundColor: C.white, borderRadius: 16, width: '31%',
    minHeight: 100, alignItems: 'center', justifyContent: 'center', padding: 8
  },
  quickIcon: { color: C.purple, fontSize: 27, marginBottom: 8 },
  quickLabel: { color: C.dark, fontSize: 11, textAlign: 'center', fontWeight: '600' },
  card: { backgroundColor: C.white, borderRadius: 18, padding: 16, marginBottom: 18 },
  transactionRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line
  },
  transactionIcon: {
    width: 43, height: 43, borderRadius: 14,
    backgroundColor: C.lavender, alignItems: 'center',
    justifyContent: 'center', marginRight: 12
  },
  transactionTitle: { color: C.dark, fontSize: 13, fontWeight: 'bold' },
  transactionAmount: { fontSize: 12, fontWeight: 'bold' },
  categoryGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    justifyContent: 'space-between', marginBottom: 16
  },
  categoryCard: {
    width: '48%', backgroundColor: C.white, borderRadius: 15,
    padding: 16, alignItems: 'center', marginBottom: 12,
    borderWidth: 1, borderColor: C.line
  },
  categorySelected: { borderColor: C.purple, backgroundColor: C.lavender },
  categoryEmoji: { fontSize: 27, marginBottom: 8 },
  categoryName: { color: C.dark, fontSize: 12, fontWeight: '600', textAlign: 'center' },
  bottomNav: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-around', backgroundColor: C.white,
    paddingTop: 9, paddingBottom: 8,
    borderTopWidth: 1, borderTopColor: C.line
  },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  navIcon: { color: C.muted, fontSize: 22 },
  navLabel: { color: C.muted, fontSize: 9, marginTop: 3 },
  activeText: { color: C.purple, fontWeight: 'bold' },
  addNav: {
    width: 48, height: 48, borderRadius: 16,
    backgroundColor: C.purple, alignItems: 'center',
    justifyContent: 'center', marginTop: -23
  },
  addNavText: { color: C.white, fontSize: 31, lineHeight: 35 },
  pills: {
    flexDirection: 'row', backgroundColor: C.lavender,
    padding: 5, borderRadius: 14, marginVertical: 15
  },
  pill: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 11 },
  pillActive: { backgroundColor: C.purple },
  pillText: { color: C.muted, fontSize: 12, fontWeight: '600' },
  pillTextActive: { color: C.white },
  empty: { textAlign: 'center', color: C.muted, padding: 24 },
  bigNumber: { color: C.dark, fontSize: 28, fontWeight: 'bold', marginTop: 8 },
  greenText: { color: C.green, fontSize: 13, fontWeight: 'bold', marginTop: 8 },
  categorySummary: { marginBottom: 18 },
  budgetCircle: {
    width: 155, height: 155, borderRadius: 78,
    borderWidth: 12, borderColor: C.purple,
    alignSelf: 'center', alignItems: 'center',
    justifyContent: 'center', marginVertical: 25
  },
  budgetPercent: { color: C.purple, fontSize: 30, fontWeight: 'bold' },
  outlineButton: {
    borderWidth: 1, borderColor: C.purple,
    borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 10
  },
  profileAvatar: {
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: C.lavender, alignSelf: 'center',
    alignItems: 'center', justifyContent: 'center', marginTop: 20
  },
  avatarText: { color: C.purple, fontSize: 36, fontWeight: 'bold' },
  profileName: {
    color: C.dark, fontSize: 21, fontWeight: 'bold',
    textAlign: 'center', marginTop: 12, marginBottom: 5
  },
  profileRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 17, borderBottomWidth: 1, borderBottomColor: C.line
  }
});