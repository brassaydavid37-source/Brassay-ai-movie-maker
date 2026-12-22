import { useEffect, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { createClient, Session } from "@supabase/supabase-js";

WebBrowser.maybeCompleteAuthSession();

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";
const appUrl = (process.env.EXPO_PUBLIC_WEB_APP_URL ?? "https://brassay-ai-movie-maker-v77l-brassay.vercel.app").replace(/\\/$/, "");
const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
    })
  : null;

type Scene = { title?: string; description?: string; prompt?: string };
type MoviePlan = { title?: string; logline?: string; synopsis?: string; scenes?: Scene[]; notice?: string };

export default function HomeScreen() {
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [idea, setIdea] = useState("");
  const [genre, setGenre] = useState("Action");
  const [style, setStyle] = useState("hollywood");
  const [duration, setDuration] = useState("30 minutes");
  const [plan, setPlan] = useState<MoviePlan | null>(null);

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
      provider: "google", options: { redirectTo, skipBrowserRedirect: true },
    });
    if (error || !data.url) { setMessage(error?.message ?? "Could not start Google sign-in."); setBusy(false); return; }
    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type === "success" && result.url) {
      const params = new URLSearchParams(result.url.split("#")[1] ?? "");
      const access_token = params.get("access_token");
      const refresh_token = params.get("refresh_token");
      if (access_token && refresh_token) {
        const { error: sessionError } = await supabase.auth.setSession({ access_token, refresh_token });
        setMessage(sessionError?.message ?? "Google sign-in complete.");
      } else setMessage("Google returned without a session. Check the Supabase redirect URL settings.");
    } else setMessage("Google sign-in was cancelled or did not complete.");
    setBusy(false);
  }

  async function generatePlan() {
    if (!idea.trim() || idea.trim().length < 10) { setMessage("Enter a movie idea with at least 10 characters."); return; }
    setBusy(true); setMessage(""); setPlan(null);
    try {
      const token = session?.access_token;
      const response = await fetch(`${appUrl}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ idea: idea.trim(), genre, style, duration, mode: "movie" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Movie planning failed.");
      setPlan(data);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not reach the BRASSAY movie planner.");
    } finally { setBusy(false); }
  }

  async function signOut() {
    await supabase?.auth.signOut();
    setSession(null);
    setPlan(null);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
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
            <Text style={styles.note}>You can preview BRASSAY story planning below without signing in. Sign in is required for account-linked features.</Text>
            {!supabase && <Text style={styles.note}>Setup required: EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.</Text>}
          </View>
        ) : (
          <View style={styles.accountRow}>
            <Text style={styles.note}>Signed in: {session.user.email}</Text>
            <Pressable onPress={signOut}><Text style={styles.link}>Sign out</Text></Pressable>
          </View>
        )}
        <View style={styles.panel}>
          <Text style={styles.heading}>BRASSAY Story Planner</Text>
          <Text style={styles.note}>Uses the existing BRASSAY server-side story planner. No paid AI API is called for this planning step. Neural video and voice generation are not enabled.</Text>
          <Text style={styles.fieldLabel}>Movie idea</Text>
          <TextInput value={idea} onChangeText={setIdea} placeholder="Describe the movie you want to create…" placeholderTextColor="#777f91" multiline style={[styles.input, styles.multiline]} />
          <Text style={styles.fieldLabel}>Genre</Text>
          <TextInput value={genre} onChangeText={setGenre} placeholder="Action" placeholderTextColor="#777f91" style={styles.input} />
          <Text style={styles.fieldLabel}>Visual style</Text>
          <TextInput value={style} onChangeText={setStyle} placeholder="hollywood, anime, chinese-cinema, african-cinema, worldwide" placeholderTextColor="#777f91" style={styles.input} />
          <Text style={styles.fieldLabel}>Film length</Text>
          <TextInput value={duration} onChangeText={setDuration} placeholder="30 minutes" placeholderTextColor="#777f91" style={styles.input} />
          <Pressable disabled={busy} onPress={generatePlan} style={styles.primary}><Text style={styles.primaryText}>{busy ? "Creating plan…" : "Create movie plan"}</Text></Pressable>
          {!!message && <Text style={styles.message}>{message}</Text>}
        </View>
        {plan && <View style={styles.panel}>
          <Text style={styles.heading}>{plan.title ?? "Your movie plan"}</Text>
          {!!plan.logline && <Text style={styles.body}>{plan.logline}</Text>}
          {!!plan.synopsis && <Text style={styles.note}>{plan.synopsis}</Text>}
          {(plan.scenes ?? []).map((scene, index) => <View key={index} style={styles.scene}>
            <Text style={styles.sceneTitle}>{index + 1}. {scene.title ?? "Scene"}</Text>
            {!!scene.description && <Text style={styles.body}>{scene.description}</Text>}
            {!!scene.prompt && <Text style={styles.note}>{scene.prompt}</Text>}
          </View>)}
          {!!plan.notice && <Text style={styles.note}>{plan.notice}</Text>}
        </View>}
        <Pressable onPress={() => WebBrowser.openBrowserAsync(appUrl)} style={styles.secondary}>
          <Text style={styles.secondaryText}>Open full BRASSAY web studio</Text>
        </Pressable>
        <Text style={styles.footer}>Android + iPhone native app • BRASSAY-built</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#090b12" },
  container: { padding: 24, width: "100%", maxWidth: 560, alignSelf: "center", gap: 16 },
  eyebrow: { color: "#b8a5ff", fontSize: 12, fontWeight: "800", letterSpacing: 3, marginTop: 20 },
  title: { color: "#fff", fontSize: 32, fontWeight: "900", letterSpacing: 1 },
  subtitle: { color: "#a4aabb", fontSize: 14, lineHeight: 21 },
  panel: { marginTop: 10, padding: 20, borderRadius: 20, backgroundColor: "#141824", borderWidth: 1, borderColor: "#282f40", gap: 13 },
  heading: { color: "#fff", fontSize: 19, fontWeight: "700" },
  fieldLabel: { color: "#d9deea", fontSize: 13, fontWeight: "700", marginTop: 4 },
  input: { backgroundColor: "#0c101a", borderWidth: 1, borderColor: "#30384b", color: "#fff", padding: 14, borderRadius: 12, fontSize: 15 },
  multiline: { minHeight: 110, textAlignVertical: "top" },
  primary: { backgroundColor: "#8d72ff", padding: 15, borderRadius: 12, alignItems: "center" },
  primaryText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  secondary: { borderWidth: 1, borderColor: "#515b72", padding: 15, borderRadius: 12, alignItems: "center" },
  secondaryText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  message: { color: "#ffd0a8", fontSize: 13 },
  note: { color: "#9da6ba", fontSize: 12, lineHeight: 18 },
  body: { color: "#d7dbea", fontSize: 14, lineHeight: 21 },
  scene: { borderTopWidth: 1, borderTopColor: "#30384b", paddingTop: 12, gap: 7 },
  sceneTitle: { color: "#c6b8ff", fontWeight: "800", fontSize: 15 },
  accountRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 },
  link: { color: "#c6b8ff", fontWeight: "700" },
  footer: { color: "#667087", fontSize: 11, textAlign: "center", marginVertical: 18 },
});
