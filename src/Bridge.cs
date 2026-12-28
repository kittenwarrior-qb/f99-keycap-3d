// F99Bridge: chuyển tín hiệu nhấn phím/chuột sang wallpaper trên chính máy này.
// - Chỉ nghe ở 127.0.0.1, bắt buộc token ngẫu nhiên, kiểm tra Host và Origin.
// - Không ghi phím ra đĩa, không giữ lịch sử, không gửi gì ra mạng.
// - Không có wallpaper nào đang kết nối thì ngừng nhận phím luôn.
using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;

[assembly: AssemblyTitle("F99 Keycap Bridge")]
[assembly: AssemblyVersion("1.0.0.0")]

static class Program {
    [STAThread]
    static void Main(string[] args) {
        bool first;
        using (var m = new Mutex(true, "F99KeycapBridge", out first)) {
            if (!first) { MessageBox.Show("F99 Bridge đang chạy rồi. Tìm biểu tượng bàn phím ở khay hệ thống.", "F99 Bridge"); return; }
            Application.EnableVisualStyles();
            var b = new Bridge(Array.IndexOf(args, "--allow-injected") >= 0);
            if (Array.IndexOf(args, "--studio") >= 0) b.OpenStudio();
            Application.Run();
            GC.KeepAlive(b);
        }
    }
}

class Client {
    public BlockingCollection<byte[]> Q = new BlockingCollection<byte[]>(512);
    public TcpClient Tcp; public volatile bool Mouse = true;
    public void Send(byte[] f) { if (!Q.IsAddingCompleted) try { Q.TryAdd(f); } catch (InvalidOperationException) { } }
}

class Bridge : NativeWindow {
    const int Port = 47899, MaxBody = 80 * 1024 * 1024;
    readonly string root = AppDomain.CurrentDomain.BaseDirectory, user, assets, lib, token;
    readonly bool injected;
    readonly List<Client> clients = new List<Client>();
    readonly NotifyIcon tray = new NotifyIcon();
    readonly System.Windows.Forms.Timer timer = new System.Windows.Forms.Timer();
    readonly SynchronizationContext ui;
    readonly Dictionary<string, int> down = new Dictionary<string, int>();
    readonly IntPtr buf = Marshal.AllocHGlobal(256);
    bool regKb, regMouse, moved; int ticks; POINT lastPt; long lastMove;
    MenuItem startItem;

    static readonly Dictionary<string, string> Static = new Dictionary<string, string> {
        {"/", "index.html"}, {"/index.html", "index.html"}, {"/app.js", "app.js"}, {"/style.css", "style.css"} };

    public Bridge(bool allowInjected) {
        injected = allowInjected;
        user = Path.Combine(root, "user"); assets = Path.Combine(user, "assets"); lib = Path.Combine(root, "keycaps");
        Directory.CreateDirectory(assets); Directory.CreateDirectory(lib);
        token = LoadToken();
        CreateHandle(new CreateParams { Caption = "F99Bridge" });
        SynchronizationContext.SetSynchronizationContext(new WindowsFormsSynchronizationContext());
        ui = SynchronizationContext.Current;

        startItem = new MenuItem("Chạy cùng Windows", delegate { ToggleStartup(); });
        tray.ContextMenu = new ContextMenu(new[] {
            new MenuItem("Mở Studio tùy chỉnh", delegate { OpenStudio(); }) { DefaultItem = true },
            new MenuItem("Mở thư mục keycaps", delegate { Process.Start("explorer.exe", "\"" + lib + "\""); }),
            startItem, new MenuItem("-"),
            new MenuItem("Thoát", delegate { tray.Visible = false; Environment.Exit(0); }) });
        tray.ContextMenu.Popup += delegate { startItem.Checked = File.Exists(Shortcut); };
        tray.DoubleClick += delegate { OpenStudio(); };
        tray.Text = "F99 Bridge"; tray.Icon = MakeIcon(); tray.Visible = true;
        timer.Interval = 33; timer.Tick += Tick;

        var l = new TcpListener(IPAddress.Loopback, Port);
        try { l.Start(); }
        catch (SocketException) { MessageBox.Show("Cổng " + Port + " đang bị chương trình khác dùng.", "F99 Bridge"); Environment.Exit(1); }
        new Thread(() => { while (true) { var c = l.AcceptTcpClient(); ThreadPool.QueueUserWorkItem(_ => Serve(c)); } }) { IsBackground = true }.Start();
    }

    // ---------- token, khởi động, biểu tượng ----------
    string LoadToken() {
        string f = Path.Combine(user, "bridge.js");
        if (File.Exists(f)) { var m = Regex.Match(File.ReadAllText(f), "token:\"([0-9a-f]{48})\""); if (m.Success) return m.Groups[1].Value; }
        var b = new byte[24]; using (var r = new RNGCryptoServiceProvider()) r.GetBytes(b);
        string t = BitConverter.ToString(b).Replace("-", "").ToLowerInvariant();
        File.WriteAllText(f, "window.KC_BRIDGE={port:" + Port + ",token:\"" + t + "\"};");
        return t;
    }
    public void OpenStudio() { Process.Start("http://127.0.0.1:" + Port + "/?studio#" + token); }
    static string Shortcut { get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Startup), "F99 Bridge.lnk"); } }
    void ToggleStartup() {
        if (File.Exists(Shortcut)) { File.Delete(Shortcut); return; }
        Type t = Type.GetTypeFromProgID("WScript.Shell"); object sh = Activator.CreateInstance(t);
        object lnk = t.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, sh, new object[] { Shortcut });
        lnk.GetType().InvokeMember("TargetPath", BindingFlags.SetProperty, null, lnk, new object[] { Application.ExecutablePath });
        lnk.GetType().InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, lnk, new object[] { root });
        lnk.GetType().InvokeMember("Save", BindingFlags.InvokeMethod, null, lnk, null);
    }
    static Icon MakeIcon() {
        using (var b = new Bitmap(32, 32)) {
            using (var g = Graphics.FromImage(b)) {
                g.Clear(Color.Transparent); g.FillRectangle(Brushes.WhiteSmoke, 1, 7, 30, 18);
                for (int y = 0; y < 3; y++) for (int x = 0; x < 5; x++) g.FillRectangle(x == 4 && y == 2 ? Brushes.OrangeRed : Brushes.DimGray, 4 + x * 5, 10 + y * 5, 4, 3);
            }
            return Icon.FromHandle(b.GetHicon());
        }
    }

    // ---------- Raw Input ----------
    [StructLayout(LayoutKind.Sequential)] struct RID { public ushort Page, Usage; public uint Flags; public IntPtr Target; }
    [StructLayout(LayoutKind.Sequential)] struct POINT { public int X, Y; }
    [DllImport("user32.dll", SetLastError = true)] static extern bool RegisterRawInputDevices(RID[] d, uint n, uint size);
    [DllImport("user32.dll")] static extern uint GetRawInputData(IntPtr h, uint cmd, IntPtr data, ref uint size, uint header);
    [DllImport("user32.dll")] static extern bool GetCursorPos(out POINT p);
    [DllImport("user32.dll")] static extern short GetAsyncKeyState(int vk);
    static readonly int Head = 8 + 2 * IntPtr.Size;

    void UpdateReg() { // chạy trên luồng UI
        bool k, m; lock (clients) { k = clients.Count > 0; m = clients.Exists(c => c.Mouse); }
        if (k != regKb) { Reg(6, k); Reg(1, k, 12); regKb = k; if (!k) down.Clear(); }
        if (m != regMouse) { Reg(2, m); regMouse = m; }
        timer.Enabled = k;
    }
    void Reg(ushort usage, bool on, ushort page = 1) {
        var d = new RID { Page = page, Usage = usage, Flags = on ? 0x100u : 1u, Target = on ? Handle : IntPtr.Zero };
        RegisterRawInputDevices(new[] { d }, 1, (uint)Marshal.SizeOf(typeof(RID)));
    }
    protected override void WndProc(ref Message msg) {
        if (msg.Msg == 0xFF) {
            uint size = 256; uint n = GetRawInputData(msg.LParam, 0x10000003, buf, ref size, (uint)Head);
            if (n != uint.MaxValue && n > 0) {
                int type = Marshal.ReadInt32(buf); bool real = Marshal.ReadIntPtr(buf, 8) != IntPtr.Zero || injected; // phím giả do Unikey bơm vào có device = 0
                if (type == 1 && real) Key();
                else if (type == 0) Mouse(real);
                else if (type == 2) Knob((int)n);
            }
        }
        base.WndProc(ref msg);
    }
    void Key() {
        int make = (ushort)Marshal.ReadInt16(buf, Head), flags = (ushort)Marshal.ReadInt16(buf, Head + 2), vk = (ushort)Marshal.ReadInt16(buf, Head + 6);
        if ((flags & 4) != 0 || vk == 0xFF || make == 0) return;
        string id = ((flags & 2) != 0 ? "E0" : "") + make.ToString((flags & 2) != 0 ? "X2" : "X");
        if ((flags & 1) == 0) { if (down.ContainsKey(id)) return; down[id] = vk; Cast("d:" + id); }
        else if (down.Remove(id)) Cast("u:" + id);
    }
    void Knob(int n) { // núm xoay gửi mã Consumer: E9 tăng, EA giảm, E2 tắt tiếng
        if (Marshal.ReadInt32(buf, Head) < 3 || n < Head + 11) return;
        int u = Marshal.ReadByte(buf, Head + 9) | Marshal.ReadByte(buf, Head + 10) << 8;
        if (u == 0xE9) Cast("k:1"); else if (u == 0xEA) Cast("k:-1"); else if (u == 0xE2) Cast("k:0");
    }
    void Mouse(bool real) {
        int f = (ushort)Marshal.ReadInt16(buf, Head + 4);
        if (f != 0) {
            if ((f & 1) != 0) Cast("b:0,1", true); if ((f & 2) != 0) Cast("b:0,0", true);
            if ((f & 4) != 0) Cast("b:1,1", true); if ((f & 8) != 0) Cast("b:1,0", true);
            if ((f & 0x400) != 0) Cast("w:" + (Marshal.ReadInt16(buf, Head + 6) > 0 ? "-1" : "1"), true);
        }
        long t = Stopwatch.GetTimestamp();
        if (t - lastMove > Stopwatch.Frequency / 62) { lastMove = t; SendCursor(); } else moved = true;
    }
    void SendCursor() {
        moved = false; POINT p; if (!GetCursorPos(out p) || (p.X == lastPt.X && p.Y == lastPt.Y)) return;
        lastPt = p; var s = Screen.PrimaryScreen.Bounds;
        double x = Math.Max(0, Math.Min(1, (p.X - s.X) / (double)s.Width)), y = Math.Max(0, Math.Min(1, (p.Y - s.Y) / (double)s.Height));
        Cast("m:" + x.ToString("0.####", System.Globalization.CultureInfo.InvariantCulture) + "," + y.ToString("0.####", System.Globalization.CultureInfo.InvariantCulture), true);
    }
    void Tick(object o, EventArgs e) {
        if (moved) SendCursor();
        if (++ticks % 15 != 0 || down.Count == 0) return;
        // khoá màn hình hoặc cửa sổ admin có thể nuốt mất sự kiện nhả phím
        foreach (var k in new List<string>(down.Keys)) if ((GetAsyncKeyState(down[k]) & 0x8000) == 0) { down.Remove(k); Cast("u:" + k); }
    }
    void Cast(string s, bool mouse = false) {
        var f = Frame(s); lock (clients) foreach (var c in clients) if (!mouse || c.Mouse) c.Send(f);
    }

    // ---------- HTTP + WebSocket ----------
    static byte[] Frame(string s) {
        var p = Encoding.UTF8.GetBytes(s); byte[] h;
        if (p.Length < 126) h = new byte[] { 0x81, (byte)p.Length };
        else if (p.Length < 65536) h = new byte[] { 0x81, 126, (byte)(p.Length >> 8), (byte)p.Length };
        else h = new byte[] { 0x81, 127, 0, 0, 0, 0, (byte)(p.Length >> 24), (byte)(p.Length >> 16), (byte)(p.Length >> 8), (byte)p.Length };
        var r = new byte[h.Length + p.Length]; h.CopyTo(r, 0); p.CopyTo(r, h.Length); return r;
    }
    static bool Same(string a, string b) { if (a == null || a.Length != b.Length) return false; int d = 0; for (int i = 0; i < a.Length; i++) d |= a[i] ^ b[i]; return d == 0; }
    static string Line(Stream s) { var b = new StringBuilder(); int c; while ((c = s.ReadByte()) >= 0) { if (c == '\n') return b.ToString().TrimEnd('\r'); if (b.Length > 8192) return null; b.Append((char)c); } return null; }
    static bool Fill(Stream s, byte[] b, int n) { int o = 0; while (o < n) { int r = s.Read(b, o, n - o); if (r <= 0) return false; o += r; } return true; }

    void Serve(TcpClient tcp) {
        try {
            using (tcp) {
                tcp.NoDelay = true; tcp.ReceiveTimeout = 10000; var s = new BufferedStream(tcp.GetStream(), 16384);
                string rl = Line(s); if (rl == null) return; var p = rl.Split(' '); if (p.Length < 2) return;
                var h = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase); string l; int n = 0;
                while (!string.IsNullOrEmpty(l = Line(s)) && n++ < 100) { int i = l.IndexOf(':'); if (i > 0) h[l.Substring(0, i)] = l.Substring(i + 1).Trim(); }
                string host, origin, self = "127.0.0.1:" + Port; h.TryGetValue("Host", out host); h.TryGetValue("Origin", out origin);
                if (host != self) { Reply(s, 403, null, null); return; } // chặn DNS rebinding
                var u = p[1].Split(new[] { '?' }, 2); string q = u.Length > 1 ? u[1] : "";
                if (u[0] == "/ws") {
                    bool okOrigin = origin == null || origin == "null" || origin.StartsWith("file:") || origin == "http://" + self;
                    var tm = Regex.Match(q, "^t=([0-9a-f]+)$");
                    if (!okOrigin || !Same(tm.Groups[1].Value, token) || !h.ContainsKey("Sec-WebSocket-Key")) { Reply(s, 403, null, null); return; }
                    WebSock(tcp, s, h["Sec-WebSocket-Key"]); return;
                }
                if (u[0].StartsWith("/api/")) {
                    string t; h.TryGetValue("X-KC", out t); if (!Same(t, token)) { Reply(s, 403, null, null); return; }
                    byte[] body = null;
                    if (p[0] == "POST") { int len; string cl; h.TryGetValue("Content-Length", out cl); if (!int.TryParse(cl, out len) || len < 0 || len > MaxBody) { Reply(s, 413, null, null); return; } body = new byte[len]; if (!Fill(s, body, len)) return; }
                    Api(s, u[0].Substring(5), q, body); return;
                }
                string f; if (p[0] == "GET" && Static.TryGetValue(u[0], out f)) Reply(s, 200, f.EndsWith("js") ? "text/javascript; charset=utf-8" : f.EndsWith("css") ? "text/css; charset=utf-8" : "text/html; charset=utf-8", File.ReadAllBytes(Path.Combine(root, f)));
                else Reply(s, 404, null, null);
            }
        } catch (IOException) { } catch (SocketException) { } catch (ObjectDisposedException) { }
    }
    static void Reply(Stream s, int code, string type, byte[] b) {
        b = b ?? new byte[0];
        var h = Encoding.ASCII.GetBytes("HTTP/1.1 " + code + " X\r\nContent-Type: " + (type ?? "text/plain") + "\r\nContent-Length: " + b.Length + "\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nX-Frame-Options: DENY\r\nCross-Origin-Resource-Policy: same-origin\r\nReferrer-Policy: no-referrer\r\nConnection: close\r\n\r\n");
        s.Write(h, 0, h.Length); s.Write(b, 0, b.Length); s.Flush();
    }
    static void Write(string file, byte[] b) { string t = file + ".tmp"; File.WriteAllBytes(t, b); if (File.Exists(file)) File.Replace(t, file, null); else File.Move(t, file); }
    static readonly Regex Ok = new Regex(@"\.(glb|gltf|stl|obj|png|jpe?g|webp)$", RegexOptions.IgnoreCase);

    void Api(Stream s, string path, string q, byte[] body) {
        const string JS = "application/json; charset=utf-8"; string stateFile = Path.Combine(user, "state.js"), pre = "window.KC_STATE=";
        if (path == "state") {
            if (body == null) { Reply(s, 200, JS, File.Exists(stateFile) ? Encoding.UTF8.GetBytes(File.ReadAllText(stateFile).Substring(pre.Length).TrimEnd(';')) : Encoding.UTF8.GetBytes("null")); return; }
            string j = Encoding.UTF8.GetString(body); lock (this) Write(stateFile, Encoding.UTF8.GetBytes(pre + j + ";")); Reply(s, 200, JS, null); Cast("s:" + j);
        } else if (path == "asset") {
            var m = Regex.Match(q, "^id=([0-9a-f]{16})$"); if (!m.Success) { Reply(s, 400, null, null); return; }
            string f = Path.Combine(assets, m.Groups[1].Value + ".js");
            if (body != null) { lock (this) Write(f, body); Reply(s, 200, JS, null); }
            else if (File.Exists(f)) Reply(s, 200, JS, File.ReadAllBytes(f)); else Reply(s, 404, null, null);
        } else if (path == "library") {
            var b = new StringBuilder("["); foreach (var f in Directory.GetFiles(lib)) if (Ok.IsMatch(f)) { if (b.Length > 1) b.Append(','); b.Append('"').Append(Uri.EscapeDataString(Path.GetFileName(f))).Append('"'); }
            Reply(s, 200, JS, Encoding.UTF8.GetBytes(b + "]"));
        } else if (path == "file") {
            string name = q.StartsWith("n=") ? Uri.UnescapeDataString(q.Substring(2)) : "";
            foreach (var f in Directory.GetFiles(lib)) if (Path.GetFileName(f) == name && Ok.IsMatch(f)) { Reply(s, 200, "application/octet-stream", File.ReadAllBytes(f)); return; }
            Reply(s, 404, null, null);
        } else Reply(s, 404, null, null);
    }

    void WebSock(TcpClient tcp, Stream s, string key) {
        string acc; using (var sha = SHA1.Create()) acc = Convert.ToBase64String(sha.ComputeHash(Encoding.ASCII.GetBytes(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11")));
        var r = Encoding.ASCII.GetBytes("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + acc + "\r\n\r\n");
        var net = tcp.GetStream(); net.Write(r, 0, r.Length); tcp.ReceiveTimeout = 0;
        var c = new Client { Tcp = tcp }; lock (clients) clients.Add(c); ui.Post(_ => UpdateReg(), null);
        new Thread(() => { try { foreach (var f in c.Q.GetConsumingEnumerable()) net.Write(f, 0, f.Length); } catch (Exception) { tcp.Close(); } }) { IsBackground = true }.Start();
        try {
            var h = new byte[4]; var k = new byte[4];
            while (Fill(s, h, 2)) {
                int op = h[0] & 15, len = h[1] & 127; if (len > 125 || (h[1] & 128) == 0) break; // client chỉ gửi lệnh ngắn
                var d = new byte[len]; if (!Fill(s, k, 4) || !Fill(s, d, len)) break; for (int i = 0; i < len; i++) d[i] ^= k[i & 3];
                if (op == 8) break;
                if (op == 9) { var o = new byte[len + 2]; o[0] = 0x8A; o[1] = (byte)len; d.CopyTo(o, 2); c.Send(o); }
                if (op == 1 && len == 2 && d[0] == 'm') { c.Mouse = d[1] == '1'; ui.Post(_ => UpdateReg(), null); }
            }
        } finally { lock (clients) clients.Remove(c); c.Q.CompleteAdding(); ui.Post(_ => UpdateReg(), null); }
    }
}
