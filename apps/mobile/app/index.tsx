import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { createClient, Session } from "@supabase/supabase-js";

WebBrowser.maybeCompleteAuthSession();

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";
const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
    })
  : null;

export default function HomeScreen() {
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  async function signInWithEmail() {
    if (!supabase) return setMessage("Add the Supabase environment values to enable sign-in.");
    setBusy(true); setMessage("");
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setMessage(error?.message ?? "Signed in.");
    setBusy(false);
  }

  async function signInWithGoogle() {
    if (!supabase) return setMessage("Add the Supabase environment values to enable sign-in.");
    setBusy(true); setMessage("");
    const redirectTo = Linking.createURL("auth/callback");
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo, skipBrowserRedirect: true },
    });
    if (error || !data.url) { setMessage(error?.message ?? "Could not start Google sign-in."); setBusy(false); return; }
    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type === "success" && result.url) {
      const parsed = Linking.parse(result.url);
      const fragment = result.url.split("#")[1] ?? "";
      const params = new URLSearchParams(fragment);
      const access_token = params.get("access_token");
      const refresh_token = params.get("refresh_token");
      if (access_token && refresh_token) {
        const { error: sessionError } = await supabase.auth.setSession({ access_token, refresh_token });
        setMessage(sessionError?.message ?? "Google sign-in complete.");
      } else {
        setMessage("Google returned without a session. Check the Supabase redirect URL settings.");
      }
    } else {
      setMessage("Google sign-in was cancelled or did not complete.");
    }
    setBusy(false);
  }

  async function signOut() {
    await supabase?.auth.signOut();
    setSession(null);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.eyebrow}>BRASSAY STUDIOS</Text>
        <Text style={styles.title}>AI MOVIE MAKER</Text>
        <Text style={styles.subtitle}>Your filmmaking workspace, built for mobile.</Text>
        {!session ? (
          <View style={styles.panel}>
            <Text style={styles.heading}>Sign in to your studio</Text>
            <TextInput value={email} onChangeText={setEmail} placeholder="Email address" placeholderTextColor="#777f91" autoCapitalize="none" keyboardType="email-address" style={styles.input} />
            <TextInput value={password} onChangeText={setPassword} placeholder="Password" placeholderTextColor="#777f91" secureTextEntry style={styles.input} />
            <Pressable disabled={busy} onPress={signInWithEmail} style={styles.primary}><Text style={styles.primaryText}>{busy ? "Please wait…" : "Sign in"}</Text></Pressable>
            <Pressable disabled={busy} onPress={signInWithGoogle} style={styles.secondary}><Text style={styles.secondaryText}>Continue with Google</Text></Pressable>
            {!!message && <Text style={styles.message}>{message}</Text>}
            {!supabase && <Text style={styles.note}>Setup required: EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.</Text>}
          </View>
        ) : (
          <View style={styles.panel}>
            <Text style={styles.heading}>Welcome to your studio</Text>
            <Text style={styles.subtitle}>{session.user.email}</Text>
            <Text style={styles.note}>Native sign-in is connected. Movie planning, project sync, and export screens will be connected to the existing BRASSAY services in the next integration pass.</Text>
            <Pressable onPress={signOut} style={styles.secondary}><Text style={styles.secondaryText}>Sign out</Text></Pressable>
          </View>
        )}
        <Text style={styles.footer}>Android + iPhone native app • BRASSAY-built</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#090b12" },
  container: { flex: 1, justifyContent: "center", padding: 24, maxWidth: 520, width: "100%", alignSelf: "center" },
  eyebrow: { color: "#b8a5ff", fontSize: 12, fontWeight: "800", letterSpacing: 3, marginBottom: 10 },
  title: { color: "#fff", fontSize: 32, fontWeight: "900", letterSpacing: 1 },
  subtitle: { color: "#a4aabb", fontSize: 14, marginTop: 8, lineHeight: 21 },
  panel: { marginTop: 30, padding: 20, borderRadius: 20, backgroundColor: "#141824", borderWidth: 1, borderColor: "#282f40", gap: 13 },
  heading: { color: "#fff", fontSize: 19, fontWeight: "700", marginBottom: 4 },
  input: { backgroundColor: "#0c101a", borderWidth: 1, borderColor: "#30384b", color: "#fff", padding: 15, borderRadius: 12, fontSize: 15 },
  primary: { backgroundColor: "#8d72ff", padding: 15, borderRadius: 12, alignItems: "center" },
  primaryText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  secondary: { borderWidth: 1, borderColor: "#515b72", padding: 15, borderRadius: 12, alignItems: "center" },
  secondaryText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  message: { color: "#d7dbea", fontSize: 13 },
  note: { color: "#9da6ba", fontSize: 12, lineHeight: 18 },
  footer: { color: "#667087", fontSize: 11, textAlign: "center", marginTop: 28 },
});
