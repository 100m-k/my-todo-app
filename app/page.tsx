// src/app/page.tsx
// ============================================
// メインページ — Supabase連携版
// ============================================
"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

// --------------------------------------------
// 型定義
// --------------------------------------------
type Task = {
  id: string;
  title: string;
  completed: boolean;
  time_of_day: "morning" | "afternoon" | "evening";
  task_date: string;
  user_id: string;
};

// ログイン中のユーザー情報の型
type User = {
  id: string;
  email?: string;
};

// ============================================
// メインコンポーネント
// ============================================
export default function Home() {
  // --- state ---
  const [tasks, setTasks] = useState<Task[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [selectedTime, setSelectedTime] = useState<Task["time_of_day"]>("morning");
  const [showCompleted, setShowCompleted] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // --- 認証メール/パスワード用 ---
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authError, setAuthError] = useState("");

  // ==========================================
  // useEffect: ページが開かれたときに実行
  // ==========================================
  useEffect(() => {
    // 現在のログイン状態を確認
    checkUser();

    // 認証状態の変化を監視する（リスナー）
    // ログイン/ログアウトしたら自動で反応する
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session?.user) {
          setUser({ id: session.user.id, email: session.user.email });
        } else {
          setUser(null);
          setTasks([]);
        }
      }
    );

    // クリーンアップ（コンポーネントが消えるときにリスナーを解除）
    return () => subscription.unsubscribe();
  }, []);

  // ユーザーが変わったらタスクを読み込む
  useEffect(() => {
    if (user) {
      fetchTasks();
    }
  }, [user]);

  // ==========================================
  // 認証関連の関数
  // ==========================================

  // ログイン状態を確認
  const checkUser = async () => {
    // async/await = 非同期処理（サーバーの応答を待つ）
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      setUser({ id: session.user.id, email: session.user.email });
    }
    setLoading(false);
  };

  // ログイン
  const handleLogin = async () => {
    setAuthError("");
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      setAuthError(error.message);
    }
  };

  // 新規登録
  const handleSignup = async () => {
    setAuthError("");
    const { error } = await supabase.auth.signUp({
      email,
      password,
    });
    if (error) {
      setAuthError(error.message);
    } else {
      setAuthError("確認メールを送信しました。メールを確認してください。");
    }
  };

  // ログアウト
  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setTasks([]);
  };

  // ==========================================
  // タスク操作の関数（Supabase版）
  // ==========================================

  // 今日の日付を YYYY-MM-DD 形式で取得
  const getTodayString = () => {
    const now = new Date();
    return now.toISOString().split("T")[0]; // "2026-02-17"
  };

  // --- タスクを全件取得（今日の分だけ） ---
  const fetchTasks = async () => {
    const today = getTodayString();

    const { data, error } = await supabase
      .from("tasks")           // tasks テーブルから
      .select("*")             // 全カラムを取得
      .eq("task_date", today)  // 今日の日付のものだけ
      .order("created_at", { ascending: true }); // 作成順

    if (error) {
      console.error("タスク取得エラー:", error);
      return;
    }

    if (data) {
      setTasks(data as Task[]);
    }
  };

  // --- タスクを追加 ---
  const addTask = async () => {
    if (inputValue.trim() === "" || !user) return;

    const { data, error } = await supabase
      .from("tasks")
      .insert([
        {
          user_id: user.id,
          title: inputValue.trim(),
          completed: false,
          time_of_day: selectedTime,
          task_date: getTodayString(),
        },
      ])
      .select()  // 追加したデータを返してもらう
      .single(); // 1件だけ返す

    if (error) {
      console.error("タスク追加エラー:", error);
      return;
    }

    if (data) {
      setTasks([...tasks, data as Task]);
      setInputValue("");
    }
  };

  // --- 完了/未完了を切り替え ---
  const toggleTask = async (id: string) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;

    const { error } = await supabase
      .from("tasks")
      .update({ completed: !task.completed })
      .eq("id", id);

    if (error) {
      console.error("タスク更新エラー:", error);
      return;
    }

    setTasks(
      tasks.map((t) =>
        t.id === id ? { ...t, completed: !t.completed } : t
      )
    );
  };

  // --- タスクを削除 ---
  const deleteTask = async (id: string) => {
    const { error } = await supabase
      .from("tasks")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("タスク削除エラー:", error);
      return;
    }

    setTasks(tasks.filter((t) => t.id !== id));
  };

  // ==========================================
  // タスクを分類
  // ==========================================
  const incompleteTasks = tasks.filter((t) => !t.completed);
  const completedTasks = tasks.filter((t) => t.completed);
  const morningTasks = incompleteTasks.filter((t) => t.time_of_day === "morning");
  const afternoonTasks = incompleteTasks.filter((t) => t.time_of_day === "afternoon");
  const eveningTasks = incompleteTasks.filter((t) => t.time_of_day === "evening");

  const today = new Date();
  const dateString = today.toLocaleDateString("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
  });

  // ==========================================
  // ローディング中
  // ==========================================
  if (loading) {
    return (
      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        backgroundColor: "#0f172a",
        color: "#e2e8f0",
        fontSize: "18px",
      }}>
        読み込み中...
      </div>
    );
  }

  // ==========================================
  // ログイン画面（未ログイン時に表示）
  // ==========================================
  if (!user) {
    return (
      <div style={{
        maxWidth: "400px",
        margin: "0 auto",
        minHeight: "100vh",
        backgroundColor: "#0f172a",
        color: "#e2e8f0",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "20px",
        fontFamily: "sans-serif",
      }}>
        <div style={{ textAlign: "center", marginBottom: "40px" }}>
          <div style={{ fontSize: "48px", marginBottom: "12px" }}>📋</div>
          <h1 style={{ fontSize: "28px", fontWeight: "bold", margin: 0 }}>
            My TODO
          </h1>
          <p style={{ color: "#64748b", marginTop: "8px" }}>
            {authMode === "login" ? "ログイン" : "新規登録"}
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <input
            type="email"
            placeholder="メールアドレス"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{
              padding: "12px 16px",
              borderRadius: "8px",
              border: "1px solid #334155",
              backgroundColor: "#1e293b",
              color: "#e2e8f0",
              fontSize: "16px",
              outline: "none",
            }}
          />
          <input
            type="password"
            placeholder="パスワード（6文字以上）"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                authMode === "login" ? handleLogin() : handleSignup();
              }
            }}
            style={{
              padding: "12px 16px",
              borderRadius: "8px",
              border: "1px solid #334155",
              backgroundColor: "#1e293b",
              color: "#e2e8f0",
              fontSize: "16px",
              outline: "none",
            }}
          />

          {/* エラーメッセージ */}
          {authError && (
            <p style={{
              color: authError.includes("確認メール") ? "#22c55e" : "#ef4444",
              fontSize: "14px",
              margin: 0,
            }}>
              {authError}
            </p>
          )}

          <button
            onClick={authMode === "login" ? handleLogin : handleSignup}
            style={{
              padding: "12px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: "#3b82f6",
              color: "white",
              fontSize: "16px",
              fontWeight: "bold",
              cursor: "pointer",
              marginTop: "8px",
            }}
          >
            {authMode === "login" ? "ログイン" : "新規登録"}
          </button>

          <button
            onClick={() => {
              setAuthMode(authMode === "login" ? "signup" : "login");
              setAuthError("");
            }}
            style={{
              background: "none",
              border: "none",
              color: "#3b82f6",
              fontSize: "14px",
              cursor: "pointer",
              marginTop: "4px",
            }}
          >
            {authMode === "login"
              ? "アカウントを作成する"
              : "既にアカウントをお持ちの方"}
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // メイン画面（ログイン済み）
  // ==========================================
  return (
    <div style={{
      maxWidth: "480px",
      margin: "0 auto",
      minHeight: "100vh",
      backgroundColor: "#0f172a",
      color: "#e2e8f0",
      fontFamily: "sans-serif",
    }}>
      {/* ヘッダー */}
      <header style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "16px 20px",
        borderBottom: "1px solid #1e293b",
      }}>
        <div style={{ fontSize: "20px", fontWeight: "bold" }}>📋 My TODO</div>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <span style={{ fontSize: "12px", color: "#64748b" }}>
            {user.email}
          </span>
          <button
            onClick={handleLogout}
            style={{
              padding: "6px 12px",
              borderRadius: "6px",
              border: "1px solid #334155",
              backgroundColor: "transparent",
              color: "#94a3b8",
              fontSize: "12px",
              cursor: "pointer",
            }}
          >
            ログアウト
          </button>
        </div>
      </header>

      {/* 日付 */}
      <div style={{
        padding: "12px 20px",
        borderBottom: "1px solid #1e293b",
        fontSize: "15px",
        color: "#94a3b8",
      }}>
        📅 {dateString}
      </div>

      {/* タスク入力エリア */}
      <div style={{
        padding: "16px 20px",
        borderBottom: "1px solid #1e293b",
      }}>
        <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
          <input
            type="text"
            placeholder="新しいタスクを入力..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addTask();
            }}
            style={{
              flex: 1,
              padding: "10px 14px",
              borderRadius: "8px",
              border: "1px solid #334155",
              backgroundColor: "#1e293b",
              color: "#e2e8f0",
              fontSize: "16px",
              outline: "none",
            }}
          />
          <button
            onClick={addTask}
            style={{
              padding: "10px 20px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: "#3b82f6",
              color: "white",
              fontSize: "16px",
              cursor: "pointer",
              fontWeight: "bold",
            }}
          >
            追加
          </button>
        </div>

        <div style={{ display: "flex", gap: "8px" }}>
          {([
            { value: "morning" as const, label: "🌅 朝" },
            { value: "afternoon" as const, label: "☀️ 昼" },
            { value: "evening" as const, label: "🌙 夜" },
          ]).map((option) => (
            <button
              key={option.value}
              onClick={() => setSelectedTime(option.value)}
              style={{
                flex: 1,
                padding: "8px",
                borderRadius: "6px",
                border: selectedTime === option.value
                  ? "2px solid #3b82f6"
                  : "1px solid #334155",
                backgroundColor: selectedTime === option.value
                  ? "#1e3a5f"
                  : "#1e293b",
                color: "#e2e8f0",
                fontSize: "14px",
                cursor: "pointer",
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* タスク一覧 */}
      <div style={{ padding: "8px 20px", paddingBottom: "100px" }}>
        <TimeSection emoji="🌅" label="朝" tasks={morningTasks} onToggle={toggleTask} onDelete={deleteTask} />
        <TimeSection emoji="☀️" label="昼" tasks={afternoonTasks} onToggle={toggleTask} onDelete={deleteTask} />
        <TimeSection emoji="🌙" label="夜" tasks={eveningTasks} onToggle={toggleTask} onDelete={deleteTask} />

        {/* 完了済み */}
        {completedTasks.length > 0 && (
          <div style={{ marginTop: "16px" }}>
            <button
              onClick={() => setShowCompleted(!showCompleted)}
              style={{
                width: "100%",
                padding: "10px 0",
                background: "none",
                border: "none",
                color: "#64748b",
                fontSize: "14px",
                cursor: "pointer",
                textAlign: "left",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <span style={{
                transform: showCompleted ? "rotate(90deg)" : "rotate(0deg)",
                display: "inline-block",
                transition: "transform 0.2s",
              }}>▶</span>
              ✅ 完了済み（{completedTasks.length}件）
            </button>
            {showCompleted && completedTasks.map((task) => (
              <TaskItem key={task.id} task={task} onToggle={toggleTask} onDelete={deleteTask} />
            ))}
          </div>
        )}

        {/* 空の状態 */}
        {tasks.length === 0 && (
          <div style={{ textAlign: "center", padding: "60px 20px", color: "#475569" }}>
            <div style={{ fontSize: "48px", marginBottom: "16px" }}>📝</div>
            <p style={{ fontSize: "16px" }}>タスクがありません</p>
            <p style={{ fontSize: "14px" }}>上の入力欄からタスクを追加しましょう！</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================
// サブコンポーネント
// ============================================


function TimeSection({
  emoji, label, tasks, onToggle, onDelete,
}: {
  emoji: string;
  label: string;
  tasks: Task[];
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  if (tasks.length === 0) return null;
  return (
    <div style={{ marginTop: "16px" }}>
      <div style={{
        fontSize: "14px", color: "#64748b", marginBottom: "8px",
        display: "flex", alignItems: "center", gap: "6px",
      }}>
        {emoji} {label}
        <div style={{ flex: 1, height: "1px", backgroundColor: "#1e293b", marginLeft: "8px" }} />
      </div>
      {tasks.map((task) => (
        <TaskItem key={task.id} task={task} onToggle={onToggle} onDelete={onDelete} />
      ))}
    </div>
  );
}

function TaskItem({
  task, onToggle, onDelete,
}: {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div style={{
      display: "flex", alignItems: "center", padding: "12px 14px",
      marginBottom: "6px", borderRadius: "8px",
      backgroundColor: task.completed ? "#0f172a" : "#1e293b",
      gap: "12px", opacity: task.completed ? 0.5 : 1,
      transition: "opacity 0.2s",
    }}>
      <button
        onClick={() => onToggle(task.id)}
        style={{
          width: "22px", height: "22px", borderRadius: "6px",
          border: task.completed ? "2px solid #22c55e" : "2px solid #475569",
          backgroundColor: task.completed ? "#22c55e" : "transparent",
          cursor: "pointer", display: "flex", alignItems: "center",
          justifyContent: "center", fontSize: "12px", color: "white", flexShrink: 0,
        }}
      >
        {task.completed && "✓"}
      </button>
      <span style={{
        flex: 1, fontSize: "15px",
        textDecoration: task.completed ? "line-through" : "none",
        color: task.completed ? "#64748b" : "#e2e8f0",
      }}>
        {task.title}
      </span>
      <button
        onClick={() => onDelete(task.id)}
        style={{
          background: "none", border: "none", color: "#475569",
          fontSize: "18px", cursor: "pointer", padding: "4px",
          borderRadius: "4px", lineHeight: 1,
        }}
      >
        🗑
      </button>
    </div>
  );
}