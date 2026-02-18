"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (isSignUp) {
      // 新規登録
      const { error } = await supabase.auth.signUp({
        email,
        password,
      });
      if (error) {
        setError(error.message);
      } else {
        router.push("/app");
      }
    } else {
      // ログイン
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        setError(error.message);
      } else {
        router.push("/app");
      }
    }

    setLoading(false);
  };

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: "#0f172a",
      padding: "20px",
    }}>
      <div style={{
        backgroundColor: "#1e293b",
        borderRadius: "16px",
        padding: "40px",
        width: "100%",
        maxWidth: "400px",
        boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
      }}>
        <h1 style={{
          color: "#f1f5f9",
          fontSize: "28px",
          textAlign: "center",
          marginBottom: "8px",
        }}>
          📋 My TODO
        </h1>
        <p style={{
          color: "#94a3b8",
          textAlign: "center",
          marginBottom: "32px",
          fontSize: "14px",
        }}>
          {isSignUp ? "アカウントを作成" : "ログイン"}
        </p>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: "16px" }}>
            <label style={{
              color: "#cbd5e1",
              fontSize: "14px",
              display: "block",
              marginBottom: "6px",
            }}>
              メールアドレス
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: "8px",
                border: "1px solid #334155",
                backgroundColor: "#0f172a",
                color: "#f1f5f9",
                fontSize: "16px",
                outline: "none",
                boxSizing: "border-box",
              }}
              placeholder="you@example.com"
            />
          </div>

          <div style={{ marginBottom: "24px" }}>
            <label style={{
              color: "#cbd5e1",
              fontSize: "14px",
              display: "block",
              marginBottom: "6px",
            }}>
              パスワード
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: "8px",
                border: "1px solid #334155",
                backgroundColor: "#0f172a",
                color: "#f1f5f9",
                fontSize: "16px",
                outline: "none",
                boxSizing: "border-box",
              }}
              placeholder="6文字以上"
            />
          </div>

          {error && (
            <p style={{
              color: "#f87171",
              fontSize: "14px",
              marginBottom: "16px",
              textAlign: "center",
            }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              padding: "14px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: loading ? "#475569" : "#3b82f6",
              color: "#ffffff",
              fontSize: "16px",
              fontWeight: "bold",
              cursor: loading ? "not-allowed" : "pointer",
            }}
          >
            {loading ? "処理中..." : isSignUp ? "登録する" : "ログイン"}
          </button>
        </form>

        <p
          onClick={() => setIsSignUp(!isSignUp)}
          style={{
            color: "#60a5fa",
            textAlign: "center",
            marginTop: "20px",
            fontSize: "14px",
            cursor: "pointer",
          }}
        >
          {isSignUp
            ? "すでにアカウントをお持ちの方はこちら"
            : "アカウントを新規作成する"}
        </p>
      </div>
    </div>
  );
}