"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Bookmark = {
  id: string;
  url: string;
  title: string;
  created_at: string;
};

export default function Home() {
  const [user, setUser] = useState<any>(null);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");

  // 🔹 Check Session
  useEffect(() => {
    const getSession = async () => {
      const { data } = await supabase.auth.getSession();
      setUser(data.session?.user ?? null);
    };

    getSession();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  // 🔹 Fetch Bookmarks
  const fetchBookmarks = async () => {
    const { data, error } = await supabase
      .from("bookmarks")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setBookmarks(data);
    }
  };

  useEffect(() => {
    if (user) {
      fetchBookmarks();
    } else {
      setBookmarks([]);
    }
  }, [user]);

  // 🔹 Google Login
  const handleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: "google",
    });
  };

  // 🔹 Logout
  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  // 🔹 Add Bookmark
  const addBookmark = async () => {
    if (!user) {
      alert("Please login first");
      return;
    }

    if (!title || !url) {
      alert("Fill all fields");
      return;
    }

    const { error } = await supabase.from("bookmarks").insert([
      {
        title,
        url,
        user_id: user.id, // 🔥 Required for RLS
      },
    ]);

    if (error) {
      alert(error.message);
    } else {
      setTitle("");
      setUrl("");
      fetchBookmarks();
    }
  };

  // 🔹 Delete Bookmark
  const deleteBookmark = async (id: string) => {
    await supabase.from("bookmarks").delete().eq("id", id);
    fetchBookmarks();
  };

  return (
    <div style={{ padding: "40px", maxWidth: "600px", margin: "auto" }}>
      <h1 style={{ fontSize: "28px", marginBottom: "20px" }}>
        Bookmark Portal
      </h1>

      {/* If Not Logged In */}
      {!user && (
        <button
          onClick={handleLogin}
          style={{
            padding: "10px 15px",
            backgroundColor: "black",
            color: "white",
            border: "none",
            cursor: "pointer",
          }}
        >
          Login with Google
        </button>
      )}

      {/* If Logged In */}
      {user && (
        <>
          <p>Welcome, {user.email}</p>

          <button
            onClick={handleLogout}
            style={{
              marginBottom: "20px",
              padding: "6px 10px",
              backgroundColor: "red",
              color: "white",
              border: "none",
              cursor: "pointer",
            }}
          >
            Logout
          </button>

          {/* Add Form */}
          <input
            type="text"
            placeholder="Bookmark Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ width: "100%", padding: "8px", marginBottom: "10px" }}
          />

          <input
            type="text"
            placeholder="Bookmark URL"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            style={{ width: "100%", padding: "8px", marginBottom: "10px" }}
          />

          <button
            onClick={addBookmark}
            style={{
              width: "100%",
              padding: "10px",
              backgroundColor: "#4f46e5",
              color: "white",
              border: "none",
              cursor: "pointer",
              marginBottom: "20px",
            }}
          >
            Add Bookmark
          </button>

          {/* Bookmark List */}
          {bookmarks.length === 0 && <p>No bookmarks yet.</p>}

          {bookmarks.map((b) => (
            <div
              key={b.id}
              style={{
                border: "1px solid #ddd",
                padding: "10px",
                marginBottom: "10px",
                borderRadius: "6px",
              }}
            >
              <h3>{b.title}</h3>
              <a href={b.url} target="_blank">
                {b.url}
              </a>
              <br />
              <button
                onClick={() => deleteBookmark(b.id)}
                style={{
                  marginTop: "8px",
                  backgroundColor: "red",
                  color: "white",
                  border: "none",
                  padding: "5px 10px",
                }}
              >
                Delete
              </button>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
