import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Text, View } from "react-native";
import { BrandHeader, Field, PrimaryButton, Screen } from "../components/ui";
import { requireSupabase } from "../lib/supabase";
import { colors } from "../lib/theme";

export default function RecoverScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [recoveryReady, setRecoveryReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function verify(url: string | null | undefined) {
      if (!url || (!url.includes("recover") && !url.includes("code=") && !url.includes("access_token="))) return;
      setLoading(true);
      setError("");
      try {
        const supabase = requireSupabase();
        const code = /[?&]code=([^&]+)/.exec(url)?.[1];
        const hash = url.split("#")[1] ?? "";
        const params = new URLSearchParams(hash);
        const accessToken = params.get("access_token");
        const refreshToken = params.get("refresh_token");
        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(decodeURIComponent(code));
          if (exchangeError) throw exchangeError;
        } else if (accessToken && refreshToken) {
          const { error: sessionError } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
          if (sessionError) throw sessionError;
        } else {
          throw new Error("The recovery link is incomplete. Request a new link.");
        }
        if (mounted) {
          setRecoveryReady(true);
          setMessage("Recovery link verified. Choose a new password.");
        }
      } catch (recoveryError) {
        if (mounted) setError(recoveryError instanceof Error ? recoveryError.message : "Could not verify the recovery link.");
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void Linking.getInitialURL().then(verify);
    const subscription = Linking.addEventListener("url", (event) => { void verify(event.url); });
    return () => { mounted = false; subscription.remove(); };
  }, []);

  async function requestLink() {
    setError(""); setMessage(""); setLoading(true);
    try {
      if (!email.trim()) throw new Error("Enter your account email.");
      const { error: recoveryError } = await requireSupabase().auth.resetPasswordForEmail(email.trim(), { redirectTo: "smartdrain://recover" });
      if (recoveryError) throw recoveryError;
      setMessage("If an account matches that email, a recovery link has been sent. Open it on this device to continue.");
    } catch (recoveryError) {
      setError(recoveryError instanceof Error ? recoveryError.message : "Could not request a recovery link.");
    } finally { setLoading(false); }
  }

  async function updatePassword() {
    setError(""); setMessage(""); setLoading(true);
    try {
      if (password.length < 8) throw new Error("Use a password of at least 8 characters.");
      const supabase = requireSupabase();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      await supabase.auth.signOut();
      router.replace("/login");
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Could not update the password.");
    } finally { setLoading(false); }
  }

  return <Screen><BrandHeader title="Recover your account" subtitle="Request a secure link or choose a new password after verifying it." /><View style={{ backgroundColor: colors.white, borderColor: colors.lightGrey, borderWidth: 1, borderRadius: 10, padding: 18 }}>
    {!recoveryReady ? <Field label="Email address" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" /> : <Field label="New password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />}
    {error ? <Text role="alert" style={{ color: colors.red, fontSize: 13, lineHeight: 20, marginBottom: 14 }}>{error}</Text> : null}
    {message ? <Text role="status" style={{ color: colors.green, fontSize: 13, lineHeight: 20, marginBottom: 14 }}>{message}</Text> : null}
    <PrimaryButton title={recoveryReady ? "Update password" : loading ? "Please wait…" : "Send recovery link"} onPress={recoveryReady ? updatePassword : requestLink} loading={loading} />
    <View style={{ marginTop: 18, alignItems: "center" }}><Text style={{ color: colors.slate, fontSize: 13 }} onPress={() => router.push("/login")}>Back to <Text style={{ color: colors.teal, fontWeight: "700" }}>login</Text></Text></View>
  </View><Text style={{ color: colors.slate, fontSize: 12, lineHeight: 18, marginTop: 18 }}>The recovery link must use the SmartDrain app scheme. Email delivery and device deep-link behavior require a runtime test.</Text></Screen>;
}
