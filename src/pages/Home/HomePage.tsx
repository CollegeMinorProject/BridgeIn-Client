// pages/Home.tsx
import SearchBar from "./Components/SearchComponet";
import PostCard, { type Post } from "./Components/CardComponent";

const mockPosts: Post[] = [
  {
    id: "1",
    username: "ava.codes",
    imageUrl:
      "https://images.unsplash.com/photo-1518770660439-4636190af475?w=800",
    caption: "Shipping dark mode today 🌙✨",
    likes: 1284,
    comments: 42,
    timeAgo: "2h ago",
  },
  {
    id: "2",
    username: "rahul.dev",
    imageUrl:
      "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800",
    caption: "New dashboard build, glassmorphism everywhere 🔮",
    likes: 932,
    comments: 18,
    timeAgo: "5h ago",
  },
  {
    id: "3",
    username: "priya.ui",
    imageUrl: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800",
    caption: "Design systems make everything faster 🚀",
    likes: 2041,
    comments: 76,
    timeAgo: "1d ago",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-[#0A0A0F]">
      {/* ambient background gradient */}
      <div className="fixed inset-0 -z-10 bg-linear-to-b from-[#12121A] to-[#0A0A0F]" />

      <SearchBar />

      <main className="space-y-6 pb-28 pt-2 lg:pb-8 lg:pl-22">
        {mockPosts.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </main>
    </div>
  );
}
