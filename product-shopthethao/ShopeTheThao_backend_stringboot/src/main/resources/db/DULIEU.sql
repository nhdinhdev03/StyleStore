/* ============================================================================
   DULIEU.sql — Dữ liệu khởi tạo hợp nhất hoàn chỉnh cho StyleStore (ProductShop)
   - Bao gồm: 4 Vai trò, Tài khoản mẫu & Admin, Sản phẩm/Biến thể/Ảnh, Kho/Phiếu nhập,
     Đơn hàng mẫu, Bình luận, Voucher, Thông báo dịp lễ, và dữ liệu địa giới VN
     2 cấp v5.2.0 (34 Tỉnh/Thành + 3.321 Phường/Xã).
   - Loại trừ dữ liệu phiên tạm thời: RefreshToken, Verification (OTP), UserHistory, Feedback.
   - Idempotent 100%: Có thể chạy lại nhiều lần không lỗi và không nhân đôi dữ liệu.
   - BẢO MẬT: Không đẩy file chứa email/dữ liệu cá nhân thật lên repository công khai.
   - Yêu cầu: Chạy SQLDUAN.sql trước khi chạy file này.
   ============================================================================ */
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET NOCOUNT ON;
GO

USE [ProductShop];
GO

/* ---------- [Roles] (4 dòng) ---------- */
SET IDENTITY_INSERT [dbo].[Roles] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[Roles] WHERE ([id] = 1 OR [name] = N'ADMIN'))
    INSERT INTO [dbo].[Roles] ([id], [name], [description]) VALUES (1, N'ADMIN', N'Quản trị viên hệ thống');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Roles] WHERE ([id] = 2 OR [name] = N'MANAGER'))
    INSERT INTO [dbo].[Roles] ([id], [name], [description]) VALUES (2, N'MANAGER', N'Quản lý vận hành');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Roles] WHERE ([id] = 3 OR [name] = N'STAFF'))
    INSERT INTO [dbo].[Roles] ([id], [name], [description]) VALUES (3, N'STAFF', N'Nhân viên cửa hàng');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Roles] WHERE ([id] = 4 OR [name] = N'USER'))
    INSERT INTO [dbo].[Roles] ([id], [name], [description]) VALUES (4, N'USER', N'Tài khoản người dùng');
SET IDENTITY_INSERT [dbo].[Roles] OFF;
DBCC CHECKIDENT (N'dbo.Roles', RESEED) WITH NO_INFOMSGS;
GO

/* ---------- [Accounts] (20 dòng) ---------- */
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts] WHERE ([id] = N'admin' OR [email] = N'nhdinh.dev031@gmail.com' OR [phone] = '0367558560'))
    INSERT INTO [dbo].[Accounts] ([id], [email], [phone], [password_hash], [fullname], [image_url], [birthday], [gender], [status], [verified], [points], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status], [google_id], [auth_provider], [last_login]) VALUES (N'admin', N'nhdinh.dev031@gmail.com', '0367558560', '$2a$10$2.lyGL7ll3EZ/btFmZVphewewjM4DM0g4/vlpGf6HGdE.TDp6d8/.', N'Dinh “FPTU” Nguyễn Hoàng', N'904393ae-cfa0-4c0d-8ca6-2343070a26bc.png', '2026-11-30', 'M', 1, 1, 0, '2026-12-18T03:05:46', '2026-12-19T02:49:21', NULL, NULL, NULL, NULL, N'LOCAL', '2026-12-19T02:49:21.1917692');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts] WHERE ([id] = N'admin123321' OR [email] = N'nhdinhpc03@gmail.com' OR [phone] = '0389307257' OR [google_id] = N'114778974575996185135'))
    INSERT INTO [dbo].[Accounts] ([id], [email], [phone], [password_hash], [fullname], [image_url], [birthday], [gender], [status], [verified], [points], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status], [google_id], [auth_provider], [last_login]) VALUES (N'admin123321', N'nhdinhpc03@gmail.com', '0389307257', '$2a$10$YhCw6F0YXI8syTX5D9MumubmR8FLT2nnBHj/iuVHhXCoU9JxxeAwG', N'dinh123', N'https://lh3.googleusercontent.com/a/ACg8ocLUXToB92jfedrEHyGdM7mPwfvgb2wNF-MSXiWhGuELVsZuAhY=s96-c', NULL, 'M', 1, 1, 0, '2026-12-16T23:20:53', '2026-12-18T19:36:45', NULL, NULL, NULL, N'114778974575996185135', N'LOCAL_GOOGLE', '2026-12-18T19:36:44.9722011');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts] WHERE ([id] = N'Dinh0208' OR [email] = N'Dinh0208@gmail.com' OR [phone] = '0293829381'))
    INSERT INTO [dbo].[Accounts] ([id], [email], [phone], [password_hash], [fullname], [image_url], [birthday], [gender], [status], [verified], [points], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status], [google_id], [auth_provider], [last_login]) VALUES (N'Dinh0208', N'Dinh0208@gmail.com', '0293829381', '$2a$10$T0MtwrmvNQiQ8fG90GQzz.c4iK9vxmqg/Y9CASs1qG9J0m93EYg46', N'Dinh0208', NULL, NULL, 'M', 1, 0, 0, '2026-12-17T18:27:55', '2026-12-17T18:28:00', NULL, NULL, NULL, NULL, N'LOCAL', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts] WHERE ([id] = N'dinh123321' OR [email] = N'dinh123321@gmail.com' OR [phone] = '0394383812'))
    INSERT INTO [dbo].[Accounts] ([id], [email], [phone], [password_hash], [fullname], [image_url], [birthday], [gender], [status], [verified], [points], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status], [google_id], [auth_provider], [last_login]) VALUES (N'dinh123321', N'dinh123321@gmail.com', '0394383812', '$2a$10$m8ZNCoICNoBPYQXX4t6X/OMDgFatd3iPAixfJWNla/8txtA0RRO9m', N'dinh123321', N'c58909f1-e061-4061-87cb-e3256e7a2b7a.png', NULL, 'M', 1, 1, 0, '2026-12-16T23:20:53', '2026-12-19T18:45:57', NULL, NULL, NULL, NULL, N'LOCAL', '2026-12-19T18:45:56.9326958');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts] WHERE ([id] = N'dinhproone' OR [email] = N'dinhproone@gmail.com' OR [google_id] = N'109658718313307328282'))
    INSERT INTO [dbo].[Accounts] ([id], [email], [phone], [password_hash], [fullname], [image_url], [birthday], [gender], [status], [verified], [points], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status], [google_id], [auth_provider], [last_login]) VALUES (N'dinhproone', N'dinhproone@gmail.com', NULL, '$2a$10$5bPhQkokGQm0C/pHTTnAwe7lLpUdL6cxVwakx06dGnCE2KsWkUzOy', N'dinhproone', N'https://lh3.googleusercontent.com/a/ACg8ocL_slE8fK6UXuDOnVf7LHvFxFwt_cISIr1GunQSqHR8l6bNzsg=s96-c', NULL, NULL, 1, 1, 0, '2026-12-17T18:45:56', '2026-12-18T03:59:56', NULL, NULL, NULL, N'109658718313307328282', N'LOCAL_GOOGLE', '2026-12-18T03:59:55.6416512');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts] WHERE ([id] = N'dinhprosix1' OR [email] = N'dinhprosix1@gmail.com' OR [google_id] = N'110334648884573328802'))
    INSERT INTO [dbo].[Accounts] ([id], [email], [phone], [password_hash], [fullname], [image_url], [birthday], [gender], [status], [verified], [points], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status], [google_id], [auth_provider], [last_login]) VALUES (N'dinhprosix1', N'dinhprosix1@gmail.com', NULL, 'OAUTH_ONLY:32384932-c170-4b00-a7ae-5ef9bcf68f1a', N'Dinh Nguyễn', N'https://lh3.googleusercontent.com/a/ACg8ocIpT7TZ_7RgEAQ6vjtQg2sJDTMR928s3VO8HeauLMF--QoXcA=s96-c', NULL, NULL, 1, 1, 0, '2026-12-18T23:47:15', '2026-12-18T23:47:15', NULL, NULL, NULL, N'110334648884573328802', N'GOOGLE', '2026-12-18T23:47:15.2361852');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts] WHERE ([id] = N'dinhprotwo' OR [email] = N'dinhprotwo@gmail.com' OR [google_id] = N'108295232777223884071'))
    INSERT INTO [dbo].[Accounts] ([id], [email], [phone], [password_hash], [fullname], [image_url], [birthday], [gender], [status], [verified], [points], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status], [google_id], [auth_provider], [last_login]) VALUES (N'dinhprotwo', N'dinhprotwo@gmail.com', NULL, 'OAUTH_ONLY:e65e99a6-9179-4e15-bdf1-e3aaf111bf14', N'Dinh Nguyễn', N'https://lh3.googleusercontent.com/a/ACg8ocJhmZ9Jcbuo85xwEH01dZtsZdwsGIlh4Qo2lzbTe6LYw5GmrA=s96-c', NULL, NULL, 1, 1, 0, '2026-12-18T02:19:32', '2026-12-19T01:04:51', NULL, NULL, NULL, N'108295232777223884071', N'GOOGLE', '2026-12-19T01:04:51.1969000');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts] WHERE ([id] = N'nhdinhdev03' OR [email] = N'nhdinh.dev03@gmail.com' OR [google_id] = N'102419668005098102183'))
    INSERT INTO [dbo].[Accounts] ([id], [email], [phone], [password_hash], [fullname], [image_url], [birthday], [gender], [status], [verified], [points], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status], [google_id], [auth_provider], [last_login]) VALUES (N'nhdinhdev03', N'nhdinh.dev03@gmail.com', NULL, 'OAUTH_ONLY:9080b351-b8f0-4b73-af04-3bac96e08eac', N'Dinh “FPTU” Nguyễn Hoàng', N'https://lh3.googleusercontent.com/a/ACg8ocIVukga41PZ3y3LjhOiPtvyNbafls8iiCr4dAad9RTQux7p_Bg=s96-c', NULL, NULL, 1, 1, 0, '2026-12-18T02:18:37', '2026-12-19T02:30:00', NULL, NULL, NULL, N'102419668005098102183', N'GOOGLE', '2026-12-19T02:29:59.9768005');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts] WHERE ([id] = N'qa_user_tmp' OR [email] = N'qa_user_tmp@stylestore.local' OR [phone] = '0988777661'))
    INSERT INTO [dbo].[Accounts] ([id], [email], [phone], [password_hash], [fullname], [image_url], [birthday], [gender], [status], [verified], [points], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status], [google_id], [auth_provider], [last_login]) VALUES (N'qa_user_tmp', N'qa_user_tmp@stylestore.local', '0988777661', '$2a$10$xrkc7rXT7q2aO8ci.uY1su4JC9XeoGGy0EPSWFC9P2V6/97UixMH2', N'QA Customer', NULL, NULL, NULL, 1, 1, 0, '2026-12-17T11:11:14', '2026-12-18T02:22:30', NULL, NULL, NULL, NULL, N'LOCAL', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts] WHERE ([id] = N'staff123' OR [email] = N'staff123@gmail.com'))
    INSERT INTO [dbo].[Accounts] ([id], [email], [phone], [password_hash], [fullname], [image_url], [birthday], [gender], [status], [verified], [points], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status], [google_id], [auth_provider], [last_login]) VALUES (N'staff123', N'staff123@gmail.com', NULL, 'OTP_ONLY:5ba4c5d2-fb9f-4b28-926a-740402817cce', N'staff123', NULL, NULL, NULL, 1, 0, 0, '2026-12-18T20:16:55', '2026-12-18T20:16:55', NULL, NULL, NULL, NULL, N'LOCAL', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts] WHERE ([id] = N'stylestoresupport' OR [email] = N'stylestore.support@gmail.com' OR [google_id] = N'104749519409710367731'))
    INSERT INTO [dbo].[Accounts] ([id], [email], [phone], [password_hash], [fullname], [image_url], [birthday], [gender], [status], [verified], [points], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status], [google_id], [auth_provider], [last_login]) VALUES (N'stylestoresupport', N'stylestore.support@gmail.com', NULL, 'OAUTH_ONLY:d1bf5fe3-89c8-4659-8112-cc8e01b2aa97', N'StyleStore Support', N'https://lh3.googleusercontent.com/a/ACg8ocLDxsrkX8uJ2gXshzUYxoKKMjWFi9Qiz8ibU3wduEJOpy6xeTQ=s96-c', NULL, NULL, 1, 1, 0, '2026-12-19T00:44:49', '2026-12-19T00:46:32', NULL, NULL, NULL, N'104749519409710367731', N'GOOGLE', '2026-12-19T00:46:32.1564620');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts] WHERE ([id] = N'U1' OR [email] = N'user1@stylestore.vn' OR [phone] = '0912345001'))
    INSERT INTO [dbo].[Accounts] ([id], [email], [phone], [password_hash], [fullname], [image_url], [birthday], [gender], [status], [verified], [points], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status], [google_id], [auth_provider], [last_login]) VALUES (N'U1', N'user1@stylestore.vn', '0912345001', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', N'Nguyễn Minh Quân', NULL, '1995-03-12', 'M', 2, 1, 120, '2026-12-16T23:20:53', '2026-12-18T20:53:02', '2026-12-18T20:53:02.2386163', N'dinh123321', N'1', NULL, N'LOCAL', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts] WHERE ([id] = N'U10' OR [email] = N'user10@stylestore.vn' OR [phone] = '0912345010'))
    INSERT INTO [dbo].[Accounts] ([id], [email], [phone], [password_hash], [fullname], [image_url], [birthday], [gender], [status], [verified], [points], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status], [google_id], [auth_provider], [last_login]) VALUES (N'U10', N'user10@stylestore.vn', '0912345010', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', N'Bùi Phương Anh', NULL, '2001-07-22', 'F', 1, 0, 0, '2026-12-16T23:20:53', '2026-12-16T23:20:53', NULL, NULL, NULL, NULL, N'LOCAL', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts] WHERE ([id] = N'U2' OR [email] = N'user2@stylestore.vn' OR [phone] = '0912345002'))
    INSERT INTO [dbo].[Accounts] ([id], [email], [phone], [password_hash], [fullname], [image_url], [birthday], [gender], [status], [verified], [points], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status], [google_id], [auth_provider], [last_login]) VALUES (N'U2', N'user2@stylestore.vn', '0912345002', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', N'Trần Bảo Ngọc', NULL, '1997-06-21', 'F', 1, 1, 85, '2026-12-16T23:20:53', '2026-12-16T23:20:53', NULL, NULL, NULL, NULL, N'LOCAL', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts] WHERE ([id] = N'U3' OR [email] = N'user3@stylestore.vn' OR [phone] = '0912345003'))
    INSERT INTO [dbo].[Accounts] ([id], [email], [phone], [password_hash], [fullname], [image_url], [birthday], [gender], [status], [verified], [points], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status], [google_id], [auth_provider], [last_login]) VALUES (N'U3', N'user3@stylestore.vn', '0912345003', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', N'Lê Hoàng Nam', NULL, '1994-11-05', 'M', 1, 1, 200, '2026-12-16T23:20:53', '2026-12-16T23:20:53', NULL, NULL, NULL, NULL, N'LOCAL', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts] WHERE ([id] = N'U4' OR [email] = N'user4@stylestore.vn' OR [phone] = '0912345004'))
    INSERT INTO [dbo].[Accounts] ([id], [email], [phone], [password_hash], [fullname], [image_url], [birthday], [gender], [status], [verified], [points], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status], [google_id], [auth_provider], [last_login]) VALUES (N'U4', N'user4@stylestore.vn', '0912345004', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', N'Phạm Thanh Hà', NULL, '1998-01-19', 'F', 1, 1, 60, '2026-12-16T23:20:53', '2026-12-16T23:20:53', NULL, NULL, NULL, NULL, N'LOCAL', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts] WHERE ([id] = N'U5' OR [email] = N'user5@stylestore.vn' OR [phone] = '0912345005'))
    INSERT INTO [dbo].[Accounts] ([id], [email], [phone], [password_hash], [fullname], [image_url], [birthday], [gender], [status], [verified], [points], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status], [google_id], [auth_provider], [last_login]) VALUES (N'U5', N'user5@stylestore.vn', '0912345005', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', N'Hoàng Quốc Việt', NULL, '1996-08-30', 'M', 1, 1, 150, '2026-12-16T23:20:53', '2026-12-16T23:20:53', NULL, NULL, NULL, NULL, N'LOCAL', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts] WHERE ([id] = N'U6' OR [email] = N'staff1@stylestore.vn' OR [phone] = '0912345006'))
    INSERT INTO [dbo].[Accounts] ([id], [email], [phone], [password_hash], [fullname], [image_url], [birthday], [gender], [status], [verified], [points], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status], [google_id], [auth_provider], [last_login]) VALUES (N'U6', N'staff1@stylestore.vn', '0912345006', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', N'Nguyễn Thu Trang', NULL, '1999-04-14', 'F', 1, 1, 0, '2026-12-16T23:20:53', '2026-12-16T23:20:53', NULL, NULL, NULL, NULL, N'LOCAL', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts] WHERE ([id] = N'U7' OR [email] = N'staff2@stylestore.vn' OR [phone] = '0912345007'))
    INSERT INTO [dbo].[Accounts] ([id], [email], [phone], [password_hash], [fullname], [image_url], [birthday], [gender], [status], [verified], [points], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status], [google_id], [auth_provider], [last_login]) VALUES (N'U7', N'staff2@stylestore.vn', '0912345007', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', N'Đặng Gia ', N'10fb7305-8ec3-4eb9-b0b1-51fd9f0d21c0.png', '1993-09-27', 'M', 1, 1, 0, '2026-12-16T23:20:53', '2026-12-17T21:45:21', NULL, NULL, NULL, NULL, N'LOCAL', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts] WHERE ([id] = N'U9' OR [email] = N'user9@stylestore.vn' OR [phone] = '0912345009'))
    INSERT INTO [dbo].[Accounts] ([id], [email], [phone], [password_hash], [fullname], [image_url], [birthday], [gender], [status], [verified], [points], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status], [google_id], [auth_provider], [last_login]) VALUES (N'U9', N'user9@stylestore.vn', '0912345009', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', N'Võ Minh Khôi', N'3507bc31-ad05-44c7-8e4c-c19f77f4da8d.png', '1997-05-16', 'M', 0, 1, 0, '2026-12-16T23:20:53', '2026-12-17T22:00:01', NULL, NULL, NULL, NULL, N'LOCAL', NULL);
GO

/* ---------- [Accounts_Roles] (20 dòng) ---------- */
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts_Roles] WHERE [account_id] = N'admin' AND [role_id] = 4)
    INSERT INTO [dbo].[Accounts_Roles] ([account_id], [role_id]) VALUES (N'admin', 4);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts_Roles] WHERE [account_id] = N'admin123321' AND [role_id] = 1)
    INSERT INTO [dbo].[Accounts_Roles] ([account_id], [role_id]) VALUES (N'admin123321', 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts_Roles] WHERE [account_id] = N'Dinh0208' AND [role_id] = 4)
    INSERT INTO [dbo].[Accounts_Roles] ([account_id], [role_id]) VALUES (N'Dinh0208', 4);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts_Roles] WHERE [account_id] = N'dinh123321' AND [role_id] = 1)
    INSERT INTO [dbo].[Accounts_Roles] ([account_id], [role_id]) VALUES (N'dinh123321', 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts_Roles] WHERE [account_id] = N'dinhproone' AND [role_id] = 4)
    INSERT INTO [dbo].[Accounts_Roles] ([account_id], [role_id]) VALUES (N'dinhproone', 4);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts_Roles] WHERE [account_id] = N'dinhprosix1' AND [role_id] = 4)
    INSERT INTO [dbo].[Accounts_Roles] ([account_id], [role_id]) VALUES (N'dinhprosix1', 4);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts_Roles] WHERE [account_id] = N'dinhprotwo' AND [role_id] = 4)
    INSERT INTO [dbo].[Accounts_Roles] ([account_id], [role_id]) VALUES (N'dinhprotwo', 4);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts_Roles] WHERE [account_id] = N'nhdinhdev03' AND [role_id] = 4)
    INSERT INTO [dbo].[Accounts_Roles] ([account_id], [role_id]) VALUES (N'nhdinhdev03', 4);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts_Roles] WHERE [account_id] = N'qa_user_tmp' AND [role_id] = 4)
    INSERT INTO [dbo].[Accounts_Roles] ([account_id], [role_id]) VALUES (N'qa_user_tmp', 4);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts_Roles] WHERE [account_id] = N'staff123' AND [role_id] = 4)
    INSERT INTO [dbo].[Accounts_Roles] ([account_id], [role_id]) VALUES (N'staff123', 4);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts_Roles] WHERE [account_id] = N'stylestoresupport' AND [role_id] = 1)
    INSERT INTO [dbo].[Accounts_Roles] ([account_id], [role_id]) VALUES (N'stylestoresupport', 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts_Roles] WHERE [account_id] = N'U1' AND [role_id] = 4)
    INSERT INTO [dbo].[Accounts_Roles] ([account_id], [role_id]) VALUES (N'U1', 4);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts_Roles] WHERE [account_id] = N'U10' AND [role_id] = 4)
    INSERT INTO [dbo].[Accounts_Roles] ([account_id], [role_id]) VALUES (N'U10', 4);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts_Roles] WHERE [account_id] = N'U2' AND [role_id] = 4)
    INSERT INTO [dbo].[Accounts_Roles] ([account_id], [role_id]) VALUES (N'U2', 4);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts_Roles] WHERE [account_id] = N'U3' AND [role_id] = 4)
    INSERT INTO [dbo].[Accounts_Roles] ([account_id], [role_id]) VALUES (N'U3', 4);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts_Roles] WHERE [account_id] = N'U4' AND [role_id] = 4)
    INSERT INTO [dbo].[Accounts_Roles] ([account_id], [role_id]) VALUES (N'U4', 4);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts_Roles] WHERE [account_id] = N'U5' AND [role_id] = 4)
    INSERT INTO [dbo].[Accounts_Roles] ([account_id], [role_id]) VALUES (N'U5', 4);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts_Roles] WHERE [account_id] = N'U6' AND [role_id] = 2)
    INSERT INTO [dbo].[Accounts_Roles] ([account_id], [role_id]) VALUES (N'U6', 2);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts_Roles] WHERE [account_id] = N'U7' AND [role_id] = 3)
    INSERT INTO [dbo].[Accounts_Roles] ([account_id], [role_id]) VALUES (N'U7', 3);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Accounts_Roles] WHERE [account_id] = N'U9' AND [role_id] = 4)
    INSERT INTO [dbo].[Accounts_Roles] ([account_id], [role_id]) VALUES (N'U9', 4);
GO

/* ---------- [Account_Addresses] (12 dòng) ---------- */
SET IDENTITY_INSERT [dbo].[Account_Addresses] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[Account_Addresses] WHERE [id] = 1)
    INSERT INTO [dbo].[Account_Addresses] ([id], [account_id], [recipient_name], [phone], [province], [ward], [street], [is_default], [province_code], [ward_code], [postal_code]) VALUES (1, N'U1', N'Nguyễn Minh Quân', '0912345001', N'TP. Hồ Chí Minh', N'Phường Bến Nghé', N'123 Lê Lợi', 1, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Account_Addresses] WHERE [id] = 2)
    INSERT INTO [dbo].[Account_Addresses] ([id], [account_id], [recipient_name], [phone], [province], [ward], [street], [is_default], [province_code], [ward_code], [postal_code]) VALUES (2, N'U2', N'Trần Bảo Ngọc', '0912345002', N'TP. Hồ Chí Minh', N'Phường Thảo Điền', N'45 Xuân Thủy', 1, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Account_Addresses] WHERE [id] = 3)
    INSERT INTO [dbo].[Account_Addresses] ([id], [account_id], [recipient_name], [phone], [province], [ward], [street], [is_default], [province_code], [ward_code], [postal_code]) VALUES (3, N'U3', N'Lê Hoàng Nam', '0912345003', N'Hà Nội', N'Phường Dịch Vọng', N'88 Cầu Giấy', 1, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Account_Addresses] WHERE [id] = 4)
    INSERT INTO [dbo].[Account_Addresses] ([id], [account_id], [recipient_name], [phone], [province], [ward], [street], [is_default], [province_code], [ward_code], [postal_code]) VALUES (4, N'U4', N'Phạm Thanh Hà', '0912345004', N'Đà Nẵng', N'Phường Hải Châu 1', N'210 Bạch Đằng', 1, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Account_Addresses] WHERE [id] = 5)
    INSERT INTO [dbo].[Account_Addresses] ([id], [account_id], [recipient_name], [phone], [province], [ward], [street], [is_default], [province_code], [ward_code], [postal_code]) VALUES (5, N'U5', N'Hoàng Quốc Việt', '0912345005', N'TP. Hồ Chí Minh', N'Phường Tân Phong', N'19 Nguyễn Lương Bằng', 1, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Account_Addresses] WHERE [id] = 6)
    INSERT INTO [dbo].[Account_Addresses] ([id], [account_id], [recipient_name], [phone], [province], [ward], [street], [is_default], [province_code], [ward_code], [postal_code]) VALUES (6, N'qa_user_tmp', N'QA Customer', '0988777661', N'TP. Ho Chi Minh', N'Phuong Ben Nghe', N'123 Le Loi', 1, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Account_Addresses] WHERE [id] = 7)
    INSERT INTO [dbo].[Account_Addresses] ([id], [account_id], [recipient_name], [phone], [province], [ward], [street], [is_default], [province_code], [ward_code], [postal_code]) VALUES (7, N'dinh123321', N'dinh123321', '0394383812', N'Thành phố Bắc Ninh', N'Phường Bố Hạ', N'siuuuuuuuuuuuuuuuuuuuuu', 1, N'24', N'07294', N'26723');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Account_Addresses] WHERE [id] = 8)
    INSERT INTO [dbo].[Account_Addresses] ([id], [account_id], [recipient_name], [phone], [province], [ward], [street], [is_default], [province_code], [ward_code], [postal_code]) VALUES (8, N'U7', N'Đặng Gia', '0912345007', N'Việt Nam', N'Chưa cập nhật', N'eqeqe', 1, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Account_Addresses] WHERE [id] = 10)
    INSERT INTO [dbo].[Account_Addresses] ([id], [account_id], [recipient_name], [phone], [province], [ward], [street], [is_default], [province_code], [ward_code], [postal_code]) VALUES (10, N'U9', N'Võ Minh Khôi', '0912345009', N'Việt Nam', N'Chưa cập nhật', N'sadda''', 1, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Account_Addresses] WHERE [id] = 11)
    INSERT INTO [dbo].[Account_Addresses] ([id], [account_id], [recipient_name], [phone], [province], [ward], [street], [is_default], [province_code], [ward_code], [postal_code]) VALUES (11, N'admin', N'Dinh “FPTU” Nguyễn Hoàng', '0367558560', N'Việt Nam', N'Chưa cập nhật', N'eqeqe', 1, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Account_Addresses] WHERE [id] = 12)
    INSERT INTO [dbo].[Account_Addresses] ([id], [account_id], [recipient_name], [phone], [province], [ward], [street], [is_default], [province_code], [ward_code], [postal_code]) VALUES (12, N'nhdinhdev03', N'dkinh', '0929392912', N'Thành phố Cần Thơ', N'Phường An Bình', N'ssssssssssss', 1, N'92', N'31150', N'94118');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Account_Addresses] WHERE [id] = 13)
    INSERT INTO [dbo].[Account_Addresses] ([id], [account_id], [recipient_name], [phone], [province], [ward], [street], [is_default], [province_code], [ward_code], [postal_code]) VALUES (13, N'stylestoresupport', N'StyleStore Support', '0389307257', N'Thành phố Bắc Ninh', N'Phường Bồng Lai', N'123123', 1, N'24', N'09295', N'16820');
SET IDENTITY_INSERT [dbo].[Account_Addresses] OFF;
DBCC CHECKIDENT (N'dbo.Account_Addresses', RESEED) WITH NO_INFOMSGS;
GO

/* ---------- [Brands] (10 dòng) ---------- */
SET IDENTITY_INSERT [dbo].[Brands] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[Brands] WHERE [id] = 1)
    INSERT INTO [dbo].[Brands] ([id], [name], [phone_number], [email], [address], [deleted_at], [deleted_by], [previous_status]) VALUES (1, N'Nike', '0901234580', N'nike@nike.com', N'Hoa Kỳ (USA)', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Brands] WHERE [id] = 2)
    INSERT INTO [dbo].[Brands] ([id], [name], [phone_number], [email], [address], [deleted_at], [deleted_by], [previous_status]) VALUES (2, N'Adidas', '0901234581', N'adidas@adidas.com', N'Đức (Germany)', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Brands] WHERE [id] = 3)
    INSERT INTO [dbo].[Brands] ([id], [name], [phone_number], [email], [address], [deleted_at], [deleted_by], [previous_status]) VALUES (3, N'Puma', '0901234582', N'puma@puma.com', N'Đức (Germany)', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Brands] WHERE [id] = 4)
    INSERT INTO [dbo].[Brands] ([id], [name], [phone_number], [email], [address], [deleted_at], [deleted_by], [previous_status]) VALUES (4, N'Under Armour', '0901234583', N'underarmour@ua.com', N'Hoa Kỳ (USA)', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Brands] WHERE [id] = 5)
    INSERT INTO [dbo].[Brands] ([id], [name], [phone_number], [email], [address], [deleted_at], [deleted_by], [previous_status]) VALUES (5, N'Reebok', '0901234584', N'reebok@reebok.com', N'Hoa Kỳ (USA)', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Brands] WHERE [id] = 6)
    INSERT INTO [dbo].[Brands] ([id], [name], [phone_number], [email], [address], [deleted_at], [deleted_by], [previous_status]) VALUES (6, N'New Balance', '0901234585', N'newbalance@nb.com', N'Hoa Kỳ (USA)', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Brands] WHERE [id] = 7)
    INSERT INTO [dbo].[Brands] ([id], [name], [phone_number], [email], [address], [deleted_at], [deleted_by], [previous_status]) VALUES (7, N'Asics', '0901234586', N'asics@asics.com', N'Nhật Bản (Japan)', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Brands] WHERE [id] = 8)
    INSERT INTO [dbo].[Brands] ([id], [name], [phone_number], [email], [address], [deleted_at], [deleted_by], [previous_status]) VALUES (8, N'Mizuno', '0901234587', N'mizuno@mizuno.com', N'Nhật Bản (Japan)', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Brands] WHERE [id] = 9)
    INSERT INTO [dbo].[Brands] ([id], [name], [phone_number], [email], [address], [deleted_at], [deleted_by], [previous_status]) VALUES (9, N'Garmin', '0901234588', N'garmin@garmin.com', N'Hoa Kỳ (USA)', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Brands] WHERE [id] = 10)
    INSERT INTO [dbo].[Brands] ([id], [name], [phone_number], [email], [address], [deleted_at], [deleted_by], [previous_status]) VALUES (10, N'Oakley', '0901234589', N'oakley@oakley.com', N'Hoa Kỳ (USA)', NULL, NULL, NULL);
SET IDENTITY_INSERT [dbo].[Brands] OFF;
DBCC CHECKIDENT (N'dbo.Brands', RESEED) WITH NO_INFOMSGS;
GO

/* ---------- [Categories] (10 dòng) ---------- */
SET IDENTITY_INSERT [dbo].[Categories] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[Categories] WHERE [id] = 1)
    INSERT INTO [dbo].[Categories] ([id], [parent_id], [name], [slug], [description], [is_active], [deleted_at], [deleted_by], [previous_status]) VALUES (1, NULL, N'Giày thể thao', 'giay-the-thao', N'Giày chạy bộ, tập luyện và thi đấu hiệu suất cao', 1, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Categories] WHERE [id] = 2)
    INSERT INTO [dbo].[Categories] ([id], [parent_id], [name], [slug], [description], [is_active], [deleted_at], [deleted_by], [previous_status]) VALUES (2, NULL, N'Áo thể thao', 'ao-the-thao', N'Áo tập thoáng khí, thấm hút mồ hôi nhanh', 1, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Categories] WHERE [id] = 3)
    INSERT INTO [dbo].[Categories] ([id], [parent_id], [name], [slug], [description], [is_active], [deleted_at], [deleted_by], [previous_status]) VALUES (3, NULL, N'Quần thể thao', 'quan-the-thao', N'Quần chạy bộ, quần tập gym co giãn 4 chiều', 1, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Categories] WHERE [id] = 4)
    INSERT INTO [dbo].[Categories] ([id], [parent_id], [name], [slug], [description], [is_active], [deleted_at], [deleted_by], [previous_status]) VALUES (4, NULL, N'Phụ kiện', 'phu-kien', N'Phụ kiện hỗ trợ vận động chuyên dụng', 1, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Categories] WHERE [id] = 5)
    INSERT INTO [dbo].[Categories] ([id], [parent_id], [name], [slug], [description], [is_active], [deleted_at], [deleted_by], [previous_status]) VALUES (5, NULL, N'Dụng cụ thể thao', 'dung-cu-the-thao', N'Dụng cụ hỗ trợ tập luyện thể chất', 1, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Categories] WHERE [id] = 6)
    INSERT INTO [dbo].[Categories] ([id], [parent_id], [name], [slug], [description], [is_active], [deleted_at], [deleted_by], [previous_status]) VALUES (6, NULL, N'Balo thể thao', 'balo-the-thao', N'Balo và túi trống thể thao chống thấm nước', 1, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Categories] WHERE [id] = 7)
    INSERT INTO [dbo].[Categories] ([id], [parent_id], [name], [slug], [description], [is_active], [deleted_at], [deleted_by], [previous_status]) VALUES (7, NULL, N'Đồng hồ thể thao', 'dong-ho-the-thao', N'Đồng hồ GPS đo nhịp tim và quãng đường', 1, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Categories] WHERE [id] = 8)
    INSERT INTO [dbo].[Categories] ([id], [parent_id], [name], [slug], [description], [is_active], [deleted_at], [deleted_by], [previous_status]) VALUES (8, NULL, N'Kính thể thao', 'kinh-the-thao', N'Kính chạy bộ và đạp xe chống tia UV400', 1, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Categories] WHERE [id] = 9)
    INSERT INTO [dbo].[Categories] ([id], [parent_id], [name], [slug], [description], [is_active], [deleted_at], [deleted_by], [previous_status]) VALUES (9, NULL, N'Nón thể thao', 'non-the-thao', N'Nón chạy bộ siêu nhẹ thoáng khí', 1, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Categories] WHERE [id] = 10)
    INSERT INTO [dbo].[Categories] ([id], [parent_id], [name], [slug], [description], [is_active], [deleted_at], [deleted_by], [previous_status]) VALUES (10, NULL, N'Vớ thể thao', 'vo-the-thao', N'Vớ nén cổ chân chống phồng rộp khi vận động', 1, NULL, NULL, NULL);
SET IDENTITY_INSERT [dbo].[Categories] OFF;
DBCC CHECKIDENT (N'dbo.Categories', RESEED) WITH NO_INFOMSGS;
GO

/* ---------- [Colors] (5 dòng) ---------- */
SET IDENTITY_INSERT [dbo].[Colors] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[Colors] WHERE [id] = 1)
    INSERT INTO [dbo].[Colors] ([id], [name], [hex_code]) VALUES (1, N'Đen', '#111111');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Colors] WHERE [id] = 2)
    INSERT INTO [dbo].[Colors] ([id], [name], [hex_code]) VALUES (2, N'Trắng', '#FFFFFF');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Colors] WHERE [id] = 3)
    INSERT INTO [dbo].[Colors] ([id], [name], [hex_code]) VALUES (3, N'Xám', '#808080');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Colors] WHERE [id] = 4)
    INSERT INTO [dbo].[Colors] ([id], [name], [hex_code]) VALUES (4, N'Đỏ Thể Thao', '#C83E2B');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Colors] WHERE [id] = 5)
    INSERT INTO [dbo].[Colors] ([id], [name], [hex_code]) VALUES (5, N'Xanh Navy', '#1E293B');
SET IDENTITY_INSERT [dbo].[Colors] OFF;
DBCC CHECKIDENT (N'dbo.Colors', RESEED) WITH NO_INFOMSGS;
GO

/* ---------- [Sizes] (11 dòng) ---------- */
SET IDENTITY_INSERT [dbo].[Sizes] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[Sizes] WHERE [id] = 1)
    INSERT INTO [dbo].[Sizes] ([id], [name], [sort_order], [deleted_at], [deleted_by], [previous_status]) VALUES (1, N'S', 1, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Sizes] WHERE [id] = 2)
    INSERT INTO [dbo].[Sizes] ([id], [name], [sort_order], [deleted_at], [deleted_by], [previous_status]) VALUES (2, N'M', 2, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Sizes] WHERE [id] = 3)
    INSERT INTO [dbo].[Sizes] ([id], [name], [sort_order], [deleted_at], [deleted_by], [previous_status]) VALUES (3, N'L', 3, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Sizes] WHERE [id] = 4)
    INSERT INTO [dbo].[Sizes] ([id], [name], [sort_order], [deleted_at], [deleted_by], [previous_status]) VALUES (4, N'XL', 4, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Sizes] WHERE [id] = 5)
    INSERT INTO [dbo].[Sizes] ([id], [name], [sort_order], [deleted_at], [deleted_by], [previous_status]) VALUES (5, N'XXL', 5, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Sizes] WHERE [id] = 6)
    INSERT INTO [dbo].[Sizes] ([id], [name], [sort_order], [deleted_at], [deleted_by], [previous_status]) VALUES (6, N'38', 6, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Sizes] WHERE [id] = 7)
    INSERT INTO [dbo].[Sizes] ([id], [name], [sort_order], [deleted_at], [deleted_by], [previous_status]) VALUES (7, N'39', 7, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Sizes] WHERE [id] = 8)
    INSERT INTO [dbo].[Sizes] ([id], [name], [sort_order], [deleted_at], [deleted_by], [previous_status]) VALUES (8, N'40', 8, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Sizes] WHERE [id] = 9)
    INSERT INTO [dbo].[Sizes] ([id], [name], [sort_order], [deleted_at], [deleted_by], [previous_status]) VALUES (9, N'41', 9, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Sizes] WHERE [id] = 10)
    INSERT INTO [dbo].[Sizes] ([id], [name], [sort_order], [deleted_at], [deleted_by], [previous_status]) VALUES (10, N'42', 10, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Sizes] WHERE [id] = 11)
    INSERT INTO [dbo].[Sizes] ([id], [name], [sort_order], [deleted_at], [deleted_by], [previous_status]) VALUES (11, N'Freesize', 11, NULL, NULL, NULL);
SET IDENTITY_INSERT [dbo].[Sizes] OFF;
DBCC CHECKIDENT (N'dbo.Sizes', RESEED) WITH NO_INFOMSGS;
GO

/* ---------- [Product_Attributes] (5 dòng) ---------- */
SET IDENTITY_INSERT [dbo].[Product_Attributes] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Attributes] WHERE [id] = 1)
    INSERT INTO [dbo].[Product_Attributes] ([id], [name], [deleted_at], [deleted_by], [previous_status]) VALUES (1, N'Chất liệu', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Attributes] WHERE [id] = 2)
    INSERT INTO [dbo].[Product_Attributes] ([id], [name], [deleted_at], [deleted_by], [previous_status]) VALUES (2, N'Công nghệ đệm / thoát ẩm', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Attributes] WHERE [id] = 3)
    INSERT INTO [dbo].[Product_Attributes] ([id], [name], [deleted_at], [deleted_by], [previous_status]) VALUES (3, N'Trọng lượng', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Attributes] WHERE [id] = 4)
    INSERT INTO [dbo].[Product_Attributes] ([id], [name], [deleted_at], [deleted_by], [previous_status]) VALUES (4, N'Khả năng kháng nước', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Attributes] WHERE [id] = 5)
    INSERT INTO [dbo].[Product_Attributes] ([id], [name], [deleted_at], [deleted_by], [previous_status]) VALUES (5, N'Môn thể thao phù hợp', NULL, NULL, NULL);
SET IDENTITY_INSERT [dbo].[Product_Attributes] OFF;
DBCC CHECKIDENT (N'dbo.Product_Attributes', RESEED) WITH NO_INFOMSGS;
GO

/* ---------- [Suppliers] (10 dòng) ---------- */
SET IDENTITY_INSERT [dbo].[Suppliers] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[Suppliers] WHERE [id] = 1)
    INSERT INTO [dbo].[Suppliers] ([id], [name], [phone_number], [email], [address], [deleted_at], [deleted_by], [previous_status]) VALUES (1, N'Công ty TNHH Thể Thao Việt', '0901234570', N'thethao@gmail.com', N'Hà Nội', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Suppliers] WHERE [id] = 2)
    INSERT INTO [dbo].[Suppliers] ([id], [name], [phone_number], [email], [address], [deleted_at], [deleted_by], [previous_status]) VALUES (2, N'Công ty CP Thể Thao Sài Gòn', '0901234571', N'saigonsport@gmail.com', N'TP. Hồ Chí Minh', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Suppliers] WHERE [id] = 3)
    INSERT INTO [dbo].[Suppliers] ([id], [name], [phone_number], [email], [address], [deleted_at], [deleted_by], [previous_status]) VALUES (3, N'Công ty TNHH Thể Thao Đà Nẵng', '0901234572', N'danangsport@gmail.com', N'Đà Nẵng', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Suppliers] WHERE [id] = 4)
    INSERT INTO [dbo].[Suppliers] ([id], [name], [phone_number], [email], [address], [deleted_at], [deleted_by], [previous_status]) VALUES (4, N'Công ty TNHH Thể Thao Cần Thơ', '0901234573', N'canthosport@gmail.com', N'Cần Thơ', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Suppliers] WHERE [id] = 5)
    INSERT INTO [dbo].[Suppliers] ([id], [name], [phone_number], [email], [address], [deleted_at], [deleted_by], [previous_status]) VALUES (5, N'Công ty TNHH Thể Thao Hải Phòng', '0901234574', N'haiphongsport@gmail.com', N'Hải Phòng', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Suppliers] WHERE [id] = 6)
    INSERT INTO [dbo].[Suppliers] ([id], [name], [phone_number], [email], [address], [deleted_at], [deleted_by], [previous_status]) VALUES (6, N'Công ty TNHH Thể Thao Huế', '0901234575', N'huesport@gmail.com', N'Huế', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Suppliers] WHERE [id] = 7)
    INSERT INTO [dbo].[Suppliers] ([id], [name], [phone_number], [email], [address], [deleted_at], [deleted_by], [previous_status]) VALUES (7, N'Công ty TNHH Thể Thao Nha Trang', '0901234576', N'nhatrangsport@gmail.com', N'Nha Trang', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Suppliers] WHERE [id] = 8)
    INSERT INTO [dbo].[Suppliers] ([id], [name], [phone_number], [email], [address], [deleted_at], [deleted_by], [previous_status]) VALUES (8, N'Công ty TNHH Thể Thao Vũng Tàu', '0901234577', N'vungtausport@gmail.com', N'Vũng Tàu', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Suppliers] WHERE [id] = 9)
    INSERT INTO [dbo].[Suppliers] ([id], [name], [phone_number], [email], [address], [deleted_at], [deleted_by], [previous_status]) VALUES (9, N'Công ty TNHH Thể Thao Bình Dương', '0901234578', N'binhduongsport@gmail.com', N'Bình Dương', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Suppliers] WHERE [id] = 10)
    INSERT INTO [dbo].[Suppliers] ([id], [name], [phone_number], [email], [address], [deleted_at], [deleted_by], [previous_status]) VALUES (10, N'Công ty TNHH Thể Thao Đồng Nai', '0901234579', N'dongnaisport@gmail.com', N'Đồng Nai', NULL, NULL, NULL);
SET IDENTITY_INSERT [dbo].[Suppliers] OFF;
DBCC CHECKIDENT (N'dbo.Suppliers', RESEED) WITH NO_INFOMSGS;
GO

/* ---------- [Products] (11 dòng) ---------- */
SET IDENTITY_INSERT [dbo].[Products] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [id] = 1)
    INSERT INTO [dbo].[Products] ([id], [category_id], [brand_id], [name], [slug], [description], [status], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status]) VALUES (1, 1, 1, N'Giày Nike Air Max Pulse', 'giay-nike-air-max-pulse', N'Giày thể thao đệm khí Air Max đàn hồi tối ưu cho chạy bộ và di chuyển hàng ngày.', 'ACTIVE', '2026-12-16T23:20:53', '2026-12-17T23:24:35', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [id] = 2)
    INSERT INTO [dbo].[Products] ([id], [category_id], [brand_id], [name], [slug], [description], [status], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status]) VALUES (2, 2, 1, N'Áo Nike Dri-FIT Run Division', 'ao-nike-dri-fit-run-division', N'Áo chạy bộ công nghệ Dri-FIT thoát ẩm siêu tốc, trọng lượng nhẹ.', 'ACTIVE', '2026-12-16T23:20:53', '2026-12-16T23:20:53', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [id] = 3)
    INSERT INTO [dbo].[Products] ([id], [category_id], [brand_id], [name], [slug], [description], [status], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status]) VALUES (3, 3, 2, N'Quần Adidas Own The Run', 'quan-adidas-own-the-run', N'Quần chạy bộ Adidas có khóa kéo chống mồ hôi và chi tiết phản quang.', 'ACTIVE', '2026-12-16T23:20:53', '2026-12-16T23:20:53', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [id] = 4)
    INSERT INTO [dbo].[Products] ([id], [category_id], [brand_id], [name], [slug], [description], [status], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status]) VALUES (4, 1, 2, N'Giày Adidas Ultraboost Light', 'giay-adidas-ultraboost-light', N'Đệm Light BOOST nhẹ hơn 30%, hoàn trả năng lượng vượt trội trên mọi cung đường.', 'ACTIVE', '2026-12-16T23:20:53', '2026-12-16T23:20:53', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [id] = 5)
    INSERT INTO [dbo].[Products] ([id], [category_id], [brand_id], [name], [slug], [description], [status], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status]) VALUES (5, 2, 3, N'Áo Puma Velocity Nitro Tee', 'ao-puma-velocity-nitro-tee', N'Áo tập luyện Puma dryCELL co giãn linh hoạt, đường may phẳng chống ma sát.', 'ACTIVE', '2026-12-16T23:20:53', '2026-12-16T23:20:53', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [id] = 6)
    INSERT INTO [dbo].[Products] ([id], [category_id], [brand_id], [name], [slug], [description], [status], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status]) VALUES (6, 6, 2, N'Balo Adidas 4ATHLTS Camper', 'balo-adidas-4athlts-camper', N'Balo thể thao đa năng ngăn chứa giày riêng biệt, đáy phủ chống thấm bền bỉ.', 'ACTIVE', '2026-12-16T23:20:53', '2026-12-16T23:20:53', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [id] = 7)
    INSERT INTO [dbo].[Products] ([id], [category_id], [brand_id], [name], [slug], [description], [status], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status]) VALUES (7, 7, 9, N'Đồng hồ Garmin Forerunner 265', 'dong-ho-garmin-forerunner-265', N'Đồng hồ chạy bộ GPS đa băng tần, màn hình AMOLED và phân tích VO2 Max chuyên sâu.', 'ACTIVE', '2026-12-16T23:20:53', '2026-12-16T23:20:53', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [id] = 8)
    INSERT INTO [dbo].[Products] ([id], [category_id], [brand_id], [name], [slug], [description], [status], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status]) VALUES (8, 8, 10, N'Kính Oakley Sutro Lite Prizm', 'kinh-oakley-sutro-lite-prizm', N'Tròng kính Prizm tăng cường tương phản mặt đường, bảo vệ 100% tia UV.', 'ACTIVE', '2026-12-16T23:20:53', '2026-12-16T23:20:53', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [id] = 9)
    INSERT INTO [dbo].[Products] ([id], [category_id], [brand_id], [name], [slug], [description], [status], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status]) VALUES (9, 9, 1, N'Nón Nike Dri-FIT AeroBill', 'non-nike-dri-fit-aerobill', N'Nón chạy bộ siêu nhẹ với rãnh thoát khí laser giúp đầu luôn khô thoáng.', 'ACTIVE', '2026-12-16T23:20:53', '2026-12-16T23:20:53', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [id] = 10)
    INSERT INTO [dbo].[Products] ([id], [category_id], [brand_id], [name], [slug], [description], [status], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status]) VALUES (10, 10, 2, N'Vớ Cổ Cao Adidas Cushioned 3S', 'vo-co-cao-adidas-cushioned-3s', N'Bộ vớ thể thao đệm gót và mũi chân nâng đỡ vòm bàn chân khi chạy cường độ cao.', 'ACTIVE', '2026-12-16T23:20:53', '2026-12-16T23:20:53', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [id] = 11)
    INSERT INTO [dbo].[Products] ([id], [category_id], [brand_id], [name], [slug], [description], [status], [created_at], [updated_at], [deleted_at], [deleted_by], [previous_status]) VALUES (11, 1, 9, N'123', '123', N'123', 'ACTIVE', '2026-12-17T11:32:51', '2026-12-17T11:32:51', NULL, NULL, NULL);
SET IDENTITY_INSERT [dbo].[Products] OFF;
DBCC CHECKIDENT (N'dbo.Products', RESEED) WITH NO_INFOMSGS;
GO

/* ---------- [Product_Variants] (24 dòng) ---------- */
SET IDENTITY_INSERT [dbo].[Product_Variants] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 1)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (1, 1, 8, 1, 'SS-NK-AM-40-BLK', 2500000.00, 34, 1, NULL, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 2)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (2, 1, 9, 1, 'SS-NK-AM-41-BLK', 2500000.00, 40, 1, NULL, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 3)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (3, 1, 10, 4, 'SS-NK-AM-42-RED', 2650000.00, 23, 1, NULL, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 4)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (4, 2, 2, 1, 'SS-NK-DF-M-BLK', 850000.00, 60, 1, NULL, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 5)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (5, 2, 3, 2, 'SS-NK-DF-L-WHT', 850000.00, 55, 1, NULL, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 6)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (6, 2, 4, 5, 'SS-NK-DF-XL-NVY', 890000.00, 35, 1, NULL, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 7)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (7, 3, 2, 1, 'SS-AD-OR-M-BLK', 750000.00, 65, 1, NULL, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 8)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (8, 3, 3, 1, 'SS-AD-OR-L-BLK', 750000.00, 55, 1, NULL, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 9)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (9, 4, 8, 2, 'SS-AD-UB-40-WHT', 3200000.00, 19, 1, NULL, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 10)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (10, 4, 9, 1, 'SS-AD-UB-41-BLK', 3200000.00, 30, 1, NULL, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 11)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (11, 4, 10, 1, 'SS-AD-UB-42-BLK', 3350000.00, 25, 1, NULL, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 12)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (12, 5, 1, 2, 'SS-PM-VN-S-WHT', 650000.00, 69, 1, NULL, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 13)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (13, 5, 2, 4, 'SS-PM-VN-M-RED', 650000.00, 80, 1, NULL, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 14)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (14, 5, 3, 1, 'SS-PM-VN-L-BLK', 680000.00, 50, 1, NULL, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 15)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (15, 6, 11, 1, 'SS-AD-BP-FS-BLK', 1200000.00, 47, 1, NULL, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 16)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (16, 7, 11, 1, 'SS-GM-265-FS-BLK', 5000000.00, 30, 1, NULL, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 17)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (17, 8, 11, 1, 'SS-OK-SL-FS-BLK', 3000000.00, 37, 1, NULL, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 18)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (18, 9, 11, 1, 'SS-NK-CP-FS-BLK', 450000.00, 40, 1, NULL, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 19)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (19, 9, 11, 2, 'SS-NK-CP-FS-WHT', 450000.00, 25, 1, NULL, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 20)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (20, 10, 2, 2, 'SS-AD-SK-M-WHT', 160000.00, 1, 1, NULL, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 22)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (22, 10, 2, NULL, 'SS-10-M', 150000.00, 82, 1, NULL, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 23)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (23, 10, 3, NULL, 'SS-10-L', 165000.00, 75, 1, NULL, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 24)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (24, 11, 8, 2, 'SS-123-40-TRANG', 1500000.00, 0, 1, 1600000.00, NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Variants] WHERE [id] = 25)
    INSERT INTO [dbo].[Product_Variants] ([id], [product_id], [size_id], [color_id], [sku], [price], [stock_quantity], [is_active], [compare_at_price], [deleted_at], [deleted_by], [previous_status]) VALUES (25, 11, 9, 3, 'SS-11-41-TRANG', 1550000.00, 0, 1, 1650000.00, NULL, NULL, NULL);
SET IDENTITY_INSERT [dbo].[Product_Variants] OFF;
DBCC CHECKIDENT (N'dbo.Product_Variants', RESEED) WITH NO_INFOMSGS;
GO

/* ---------- [Product_Images] (25 dòng) ---------- */
SET IDENTITY_INSERT [dbo].[Product_Images] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 15)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (15, 10, NULL, N'7833fe1b-04d5-45a2-a3b8-b51922ebf63f.png', 0, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 16)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (16, 10, NULL, N'f365cad2-f1d9-47b7-b36d-4868869957f4.png', 1, 0);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 17)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (17, 10, NULL, N'2ce1538b-ec4a-40c9-99f0-3a86f3813e43.jpg', 2, 0);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 22)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (22, 11, 2, N'bd31b810-78ba-4000-b598-e9f28b5906da.jpg', 0, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 23)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (23, 11, 3, N'9cc553cf-c71e-419a-af28-ac420b0270be.png', 1, 0);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 24)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (24, 1, 1, N'287bf948-9958-4ea7-bab9-96a18a45bca9_FN8779-496-1.jpg', 0, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 25)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (25, 1, 4, N'01457e56-2780-476d-bf31-fe8e98375e58_Áo bóng đá chính hãng Liverpool thứ 3 1.jpg', 1, 0);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 26)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (26, 2, 1, N'717d2a25-4fee-44f4-965b-8e5cc4066498_Áo bóng đá chính hãng Nike Paris Saint-Germain sân khách 1.jpg', 0, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 27)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (27, 2, 2, N'6ca8b786-93b2-430d-8d5c-17a09f92766e_Áo bóng đá chính hãng Nike Paris Saint-Germain sân khách 2.jpg', 1, 0);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 28)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (28, 2, 5, N'0860aa70-fe5a-413d-9622-630661d9117e_Áo bóng đá chính hãng Chelsea Sân khách 2024 25 1.jpg', 2, 0);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 29)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (29, 3, 1, N'8da62558-f8d5-4708-9255-7d910edcc964_Áo bóng đá chính hãng Manchester United Sân khách 2023 24 1.jpg', 0, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 30)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (30, 3, 1, N'26d8a267-d61a-4bff-950a-7425673af402_Áo bóng đá chính hãng Manchester United Sân khách 2023 24 2.jpg', 1, 0);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 31)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (31, 4, 1, N'25cdd374-4cd9-470e-9316-34e865ff70e7_Áo bóng đá chính hãng Liverpool sân khách 2024 25 1.jpg', 0, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 32)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (32, 4, 2, N'2323c147-f5b2-40aa-9c07-5ebb4f48ae80_Áo bóng đá chính hãng Liverpool sân khách 2024 25 2.jpg', 1, 0);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 33)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (33, 5, 1, N'1df51978-00a9-4aaa-8f07-853418358bfc_Áo tập luyện chính hãng Arsenal 2024 25 1.jpg', 0, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 34)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (34, 5, 2, N'0d096e26-de13-4f50-ac07-a08c3d94d95f_Áo tập luyện chính hãng Arsenal 2024 25 2.jpg', 1, 0);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 35)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (35, 5, 4, N'a39be10b-05cc-4853-8a4a-37aa1603ee57_Áo bóng đá chính hãng Arsenal thứ 3 2.jpg', 2, 0);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 36)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (36, 6, 1, N'0860aa70-fe5a-413d-9622-630661d9117e_Áo bóng đá chính hãng Chelsea Sân khách 2024 25 1.jpg', 0, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 37)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (37, 6, 1, N'1f3aea69-f9a6-4378-9182-b75243934024_Áo bóng đá chính hãng Chelsea Sân khách 2024 25 2.jpg', 1, 0);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 38)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (38, 7, 1, N'0c4c4e66-3420-4112-9498-b5fde7f518ac_IMG_1457.jpeg', 0, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 39)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (39, 7, 1, N'616e02f8-b6b9-4efc-829a-169f72e72737.png', 1, 0);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 40)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (40, 8, 1, N'904393ae-cfa0-4c0d-8ca6-2343070a26bc.png', 0, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 41)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (41, 8, 1, N'2ce1538b-ec4a-40c9-99f0-3a86f3813e43.jpg', 1, 0);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 42)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (42, 9, 1, N'01457e56-2780-476d-bf31-fe8e98375e58_Áo bóng đá chính hãng Liverpool thứ 3 1.jpg', 0, 1);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Images] WHERE [id] = 43)
    INSERT INTO [dbo].[Product_Images] ([id], [product_id], [color_id], [image_url], [sort_order], [is_primary]) VALUES (43, 9, 2, N'a39be10b-05cc-4853-8a4a-37aa1603ee57_Áo bóng đá chính hãng Arsenal thứ 3 2.jpg', 1, 0);
SET IDENTITY_INSERT [dbo].[Product_Images] OFF;
DBCC CHECKIDENT (N'dbo.Product_Images', RESEED) WITH NO_INFOMSGS;
GO

/* ---------- [Product_Attribute_Mappings] (10 dòng) ---------- */
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Attribute_Mappings] WHERE [product_id] = 1 AND [attribute_id] = 2)
    INSERT INTO [dbo].[Product_Attribute_Mappings] ([product_id], [attribute_id], [value]) VALUES (1, 2, N'Đệm khí Air Max điểm tựa kép');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Attribute_Mappings] WHERE [product_id] = 1 AND [attribute_id] = 5)
    INSERT INTO [dbo].[Product_Attribute_Mappings] ([product_id], [attribute_id], [value]) VALUES (1, 5, N'Chạy bộ & Tập luyện đa năng');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Attribute_Mappings] WHERE [product_id] = 2 AND [attribute_id] = 1)
    INSERT INTO [dbo].[Product_Attribute_Mappings] ([product_id], [attribute_id], [value]) VALUES (2, 1, N'Polyester tái chế pha Spandex thoáng khí');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Attribute_Mappings] WHERE [product_id] = 2 AND [attribute_id] = 2)
    INSERT INTO [dbo].[Product_Attribute_Mappings] ([product_id], [attribute_id], [value]) VALUES (2, 2, N'Nike Dri-FIT ADV');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Attribute_Mappings] WHERE [product_id] = 3 AND [attribute_id] = 1)
    INSERT INTO [dbo].[Product_Attribute_Mappings] ([product_id], [attribute_id], [value]) VALUES (3, 1, N'100% Polyester AEROREADY');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Attribute_Mappings] WHERE [product_id] = 4 AND [attribute_id] = 2)
    INSERT INTO [dbo].[Product_Attribute_Mappings] ([product_id], [attribute_id], [value]) VALUES (4, 2, N'Light BOOST & Đế ngoài Continental');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Attribute_Mappings] WHERE [product_id] = 4 AND [attribute_id] = 3)
    INSERT INTO [dbo].[Product_Attribute_Mappings] ([product_id], [attribute_id], [value]) VALUES (4, 3, N'293g (Size 41 EU)');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Attribute_Mappings] WHERE [product_id] = 6 AND [attribute_id] = 4)
    INSERT INTO [dbo].[Product_Attribute_Mappings] ([product_id], [attribute_id], [value]) VALUES (6, 4, N'Đáy phủ TPE chống thấm ẩm');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Attribute_Mappings] WHERE [product_id] = 7 AND [attribute_id] = 4)
    INSERT INTO [dbo].[Product_Attribute_Mappings] ([product_id], [attribute_id], [value]) VALUES (7, 4, N'Chuẩn bơi lội 5 ATM');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Product_Attribute_Mappings] WHERE [product_id] = 8 AND [attribute_id] = 1)
    INSERT INTO [dbo].[Product_Attribute_Mappings] ([product_id], [attribute_id], [value]) VALUES (8, 1, N'Gọng O-Matter siêu nhẹ, tròng Prizm UV400');
GO

/* ---------- [cancel_reasons] (6 dòng) ---------- */
SET IDENTITY_INSERT [dbo].[cancel_reasons] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[cancel_reasons] WHERE [id] = 1)
    INSERT INTO [dbo].[cancel_reasons] ([id], [reason]) VALUES (1, N'Đổi ý, không muốn mua nữa');
IF NOT EXISTS (SELECT 1 FROM [dbo].[cancel_reasons] WHERE [id] = 2)
    INSERT INTO [dbo].[cancel_reasons] ([id], [reason]) VALUES (2, N'Đặt nhầm sản phẩm hoặc size');
IF NOT EXISTS (SELECT 1 FROM [dbo].[cancel_reasons] WHERE [id] = 3)
    INSERT INTO [dbo].[cancel_reasons] ([id], [reason]) VALUES (3, N'Muốn đổi địa chỉ giao hàng');
IF NOT EXISTS (SELECT 1 FROM [dbo].[cancel_reasons] WHERE [id] = 4)
    INSERT INTO [dbo].[cancel_reasons] ([id], [reason]) VALUES (4, N'Thời gian giao hàng chậm hơn dự kiến');
IF NOT EXISTS (SELECT 1 FROM [dbo].[cancel_reasons] WHERE [id] = 5)
    INSERT INTO [dbo].[cancel_reasons] ([id], [reason]) VALUES (5, N'Tìm thấy chương trình ưu đãi khác');
IF NOT EXISTS (SELECT 1 FROM [dbo].[cancel_reasons] WHERE [id] = 6)
    INSERT INTO [dbo].[cancel_reasons] ([id], [reason]) VALUES (6, N'Shop tạm hết hàng');
SET IDENTITY_INSERT [dbo].[cancel_reasons] OFF;
DBCC CHECKIDENT (N'dbo.cancel_reasons', RESEED) WITH NO_INFOMSGS;
GO

/* ---------- [lock_reasons] (1 dòng) ---------- */
SET IDENTITY_INSERT [dbo].[lock_reasons] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[lock_reasons] WHERE [id] = 1)
    INSERT INTO [dbo].[lock_reasons] ([id], [account_id], [reason], [created_at]) VALUES (1, N'U9', N'sssssssss', '2026-12-17T22:00:01');
SET IDENTITY_INSERT [dbo].[lock_reasons] OFF;
DBCC CHECKIDENT (N'dbo.lock_reasons', RESEED) WITH NO_INFOMSGS;
GO

/* ---------- [Vouchers] (4 dòng) ---------- */
SET IDENTITY_INSERT [dbo].[Vouchers] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[Vouchers] WHERE ([id] = 1 OR [code] = 'SPORT10'))
    INSERT INTO [dbo].[Vouchers] ([id], [code], [discount_type], [discount_value], [max_discount], [min_order_amount], [usage_limit], [used_count], [starts_at], [ends_at]) VALUES (1, 'SPORT10', 'PERCENT', 10.00, 300000.00, 500000.00, 500, 0, '2026-11-16T23:20:53', '2028-12-30T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Vouchers] WHERE ([id] = 2 OR [code] = 'STYLESTORE15'))
    INSERT INTO [dbo].[Vouchers] ([id], [code], [discount_type], [discount_value], [max_discount], [min_order_amount], [usage_limit], [used_count], [starts_at], [ends_at]) VALUES (2, 'STYLESTORE15', 'PERCENT', 15.00, 500000.00, 1500000.00, 300, 2, '2026-11-16T23:20:53', '2028-12-16T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Vouchers] WHERE ([id] = 3 OR [code] = 'DINHMUI2027'))
    INSERT INTO [dbo].[Vouchers] ([id], [code], [discount_type], [discount_value], [max_discount], [min_order_amount], [usage_limit], [used_count], [starts_at], [ends_at]) VALUES (3, 'DINHMUI2027', 'PERCENT', 20.00, 1000000.00, 3000000.00, 150, 1, '2026-11-16T23:20:53', '2028-12-30T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Vouchers] WHERE ([id] = 4 OR [code] = 'DSCDCS1'))
    INSERT INTO [dbo].[Vouchers] ([id], [code], [discount_type], [discount_value], [max_discount], [min_order_amount], [usage_limit], [used_count], [starts_at], [ends_at]) VALUES (4, 'DSCDCS1', 'PERCENT', 5.00, NULL, 500000.00, 100, 1, '2026-12-19T00:00:00', '2026-12-26T23:59:59');
SET IDENTITY_INSERT [dbo].[Vouchers] OFF;
DBCC CHECKIDENT (N'dbo.Vouchers', RESEED) WITH NO_INFOMSGS;
GO

/* ---------- [Site_Announcements] (2 dòng) ---------- */
SET IDENTITY_INSERT [dbo].[Site_Announcements] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[Site_Announcements] WHERE [id] = 4)
    INSERT INTO [dbo].[Site_Announcements] ([id], [name], [render_mode], [theme_preset], [badge_text], [title], [subtitle], [message], [image_url], [cta_label], [cta_url], [effect_type], [custom_html], [custom_css], [display_scope], [display_frequency], [is_active], [priority], [starts_at], [ends_at], [created_at], [updated_at], [custom_js], [popup_size]) VALUES (4, N'Chúc Mừng Năm Mới — Xuân An Khang', 'CUSTOM_CODE', 'TET', NULL, N'Chúc Mừng Năm Mới — Xuân An Khang', NULL, NULL, NULL, NULL, NULL, 'NONE', CAST(N'' AS NVARCHAR(MAX)) + N'<div class="bg-glow" aria-hidden="true"></div>' + NCHAR(13) + NCHAR(10) + N'  <div class="bg-pattern" aria-hidden="true"></div>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'  <!-- Cánh hoa mai & hoa đào rơi bằng CSS thuần -->' + NCHAR(13) + NCHAR(10) + N'  <div class="css-petals" aria-hidden="true">' + NCHAR(13) + NCHAR(10) + N'    <span class="petal"></span>' + NCHAR(13) + NCHAR(10) + N'    <span class="petal peach"></span>' + NCHAR(13) + NCHAR(10) + N'    <span class="petal"></span>' + NCHAR(13) + NCHAR(10) + N'    <span class="petal"></span>' + NCHAR(13) + NCHAR(10) + N'    <span class="petal peach"></span>' + NCHAR(13) + NCHAR(10) + N'    <span class="petal"></span>' + NCHAR(13) + NCHAR(10) + N'    <span class="petal peach"></span>' + NCHAR(13) + NCHAR(10) + N'    <span class="petal"></span>' + NCHAR(13) + NCHAR(10) + N'    <span class="petal"></span>' + NCHAR(13) + NCHAR(10) + N'    <span class="petal peach"></span>' + NCHAR(13) + NCHAR(10) + N'    <span class="petal"></span>' + NCHAR(13) + NCHAR(10) + N'  </div>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'  <!-- Canvas pháo hoa / bụi vàng (JS) -->' + NCHAR(13) + NCHAR(10) + N'  <canvas id="fx-canvas" aria-hidden="true"></canvas>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'  <!-- Đèn lồng trái -->' + NCHAR(13) + NCHAR(10) + N'  <svg class="lantern lantern-left" viewBox="0 0 80 150" fill="none" aria-hidden="true">' + NCHAR(13) + NCHAR(10) + N'    <line x1="40" y1="0" x2="40" y2="26" stroke="#e9bf63" stroke-width="2.5"/>' + NCHAR(13) + NCHAR(10) + N'    <rect x="27" y="24" width="26" height="8" rx="3" fill="url(#goldCap)"/>' + NCHAR(13) + NCHAR(10) + N'    <ellipse cx="40" cy="64" rx="28" ry="34" fill="url(#lanternBody)" stroke="#f2c464" stroke-width="1.2"/>' + NCHAR(13) + NCHAR(10) + N'    <ellipse cx="40" cy="64" rx="18" ry="33" stroke="#f7cf78" stroke-opacity="0.45" stroke-width="1"/>' + NCHAR(13) + NCHAR(10) + N'    <ellipse cx="40" cy="64" rx="8" ry="33" stroke="#f7cf78" stroke-opacity="0.4" stroke-width="1"/>' + NCHAR(13) + NCHAR(10) + N'    <rect x="28" y="96" width="24" height="8" rx="3" fill="url(#goldCap)"/>' + NCHAR(13) + NCHAR(10) + N'    <line x1="40" y1="104" x2="40" y2="142" stroke="#f1c568" stroke-width="3"/>' + NCHAR(13) + NCHAR(10) + N'    <line x1="36" y1="104" x2="34" y2="136" stroke="#d53c34" stroke-width="2"/>' + NCHAR(13) + NCHAR(10) + N'    <line x1="44" y1="104" x2="46" y2="136" stroke="#d53c34" stroke-width="2"/>' + NCHAR(13) + NCHAR(10) + N'    <defs>' + NCHAR(13) + NCHAR(10) + N'      <radialGradient id="lanternBody" cx="50%" cy="38%" r="60%">' + NCHAR(13) + NCHAR(10) + N'        <stop offset="0%" stop-color="#f04c34"/>' + NCHAR(13) + NCHAR(10) + N'        <stop offset="65%" stop-color="#b4171c"/>' + NCHAR(13) + NCHAR(10) + N'        <stop offset="100%" stop-color="#6b090e"/>' + NCHAR(13) + NCHAR(10) + N'      </radialGradient>' + NCHAR(13) + NCHAR(10) + N'      <linearGradient id="goldCap" x1="0" y1="0" x2="1" y2="0">' + NCHAR(13) + NCHAR(10) + N'        <stop offset="0%" stop-color="#a8701f"/>' + NCHAR(13) + NCHAR(10) + N'        <stop offset="50%" stop-color="#fbe39c"/>' + NCHAR(13) + NCHAR(10) + N'        <stop offset="100%" stop-color="#9e6619"/>' + NCHAR(13) + NCHAR(10) + N'      </linearGradient>' + NCHAR(13) + NCHAR(10) + N'    </defs>' + NCHAR(13) + NCHAR(10) + N'  </svg>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'  <!-- Đèn lồng phải -->' + NCHAR(13) + NCHAR(10) + N'  <svg class="lantern lantern-right" viewBox="0 0 80 150" fill="none" aria-hidden="true">' + NCHAR(13) + NCHAR(10) + N'    <line x1="40" y1="0" x2="40" y2="26" stroke="#e9bf63" stroke-width="2.5"/>' + NCHAR(13) + NCHAR(10) + N'    <rect x="27" y="24" width="26" height="8" rx="3" fill="url(#goldCapR)"/>' + NCHAR(13) + NCHAR(10) + N'    <ellipse cx="40" cy="64" rx="28" ry="34" fill="url(#lanternBodyR)" stroke="#f2c464" stroke-width="1.2"/>' + NCHAR(13) + NCHAR(10) + N'    <ellipse cx="40" cy="64" rx="18" ry="33" stroke="#f7cf78" stroke-opacity="0.45" stroke-width="1"/>' + NCHAR(13) + NCHAR(10) + N'    <ellipse cx="40" cy="64" rx="8" ry="33" stroke="#f7cf78" stroke-opacity="0.4" stroke-width="1"/>' + NCHAR(13) + NCHAR(10) + N'    <rect x="28" y="96" width="24" height="8" rx="3" fill="url(#goldCapR)"/>' + NCHAR(13) + NCHAR(10) + N'    <line x1="40" y1="104" x2="40" y2="142" stroke="#f1c568" stroke-width="3"/>' + NCHAR(13) + NCHAR(10) + N'    <line x1="36" y1="104" x2="34" y2="136" stroke="#d53c34" stroke-width="2"/>' + NCHAR(13) + NCHAR(10) + N'    <line x1="44" y1="104" x2="46" y2="136" stroke="#d53c34" stroke-width="2"/>' + NCHAR(13) + NCHAR(10) + N'    <defs>' + NCHAR(13) + NCHAR(10) + N'      <radialGradient id="lanternBodyR" cx="50%" cy="38%" r="60%">' + NCHAR(13) + NCHAR(10) + N'        <stop offset="0%" stop-color="#f04c34"/>' + NCHAR(13) + NCHAR(10) + N'        <stop offset="65%" stop-color="#b4171c"/>' + NCHAR(13) + NCHAR(10) + N'        <stop offset="100%" stop-color="#6b090e"/>' + NCHAR(13) + NCHAR(10) + N'      </radialGradient>' + NCHAR(13) + NCHAR(10) + N'      <linearGradient id="goldCapR" x1="0" y1="0" x2="1" y2="0">' + NCHAR(13) + NCHAR(10) + N'        <stop offset="0%" stop-color="#a8701f"/>' + NCHAR(13) + NCHAR(10) + N'        <stop offset="50%" stop-color="#fbe39c"/>' + NCHAR(13) + NCHAR(10) + N'        <stop offset="100%" stop-color="#9e6619"/>' + NCHAR(13) + NCHAR(10) + N'      </linearGradient>' + NCHAR(13) + NCHAR(10) + N'    </defs>' + NCHAR(13) + NCHAR(10) + N'  </svg>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'  <!-- Thiệp chúc Tết chính -->' + NCHAR(13) + NCHAR(10) + N'  <div class="stage">' + NCHAR(13) + NCHAR(10) + N'    <main class="tet-card" role="dialog" aria-modal="true" aria-labelledby="tet-title">' + NCHAR(13) + NCHAR(10) + N'      <!-- Hoa văn 4 góc -->' + NCHAR(13) + NCHAR(10) + N'      <svg class="corner tl" viewBox="0 0 24 24" fill="none" aria-hidden="true">' + NCHAR(13) + NCHAR(10) + N'        <path d="M1 23V1H23M6 16V6H16" stroke="#f3cf7c" stroke-width="1.5"/>' + NCHAR(13) + NCHAR(10) + N'      </svg>' + NCHAR(13) + NCHAR(10) + N'      <svg class="corner tr" viewBox="0 0 24 24" fill="none" aria-hidden="true">' + NCHAR(13) + NCHAR(10) + N'        <path d="M1 23V1H23M6 16V6H16" stroke="#f3cf7c" stroke-width="1.5"/>' + NCHAR(13) + NCHAR(10) + N'      </svg>' + NCHAR(13) + NCHAR(10) + N'      <svg class="corner bl" viewBox="0 0 24 24" fill="none" aria-hidden="true">' + NCHAR(13) + NCHAR(10) + N'        <path d="M1 23V1H23M6 16V6H16" stroke="#f3cf7c" stroke-width="1.5"/>' + NCHAR(13) + NCHAR(10) + N'      </svg>' + NCHAR(13) + NCHAR(10) + N'      <svg class="corner br" viewBox="0 0 24 24" fill="none" aria-hidden="true">' + NCHAR(13) + NCHAR(10) + N'        <path d="M1 23V1H23M6 16V6H16" stroke="#f3cf7c" stroke-width="1.5"/>' + NCHAR(13) + NCHAR(10) + N'      </svg>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'      <button type="button" class="close-btn" id="btn-close" aria-label="Đóng thông báo">&times;</button>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'      <!-- Biểu tượng hoa mai 5 cánh -->' + NCHAR(13) + NCHAR(10) + N'      <svg class="blossom-mark" viewBox="0 0 64 64" fill="none" aria-hidden="true">' + NCHAR(13) + NCHAR(10) + N'        <g transform="translate(32,32)">' + NCHAR(13) + NCHAR(10) + N'          <circle cy="-14" r="9" fill="#f7d67b"/>' + NCHAR(13) + NCHAR(10) + N'          <circle cy="-14" r="9" fill="#f7d67b" transform="rotate(72)"/>' + NCHAR(13) + NCHAR(10) + N'          <circle cy="-14" r="9" fill="#f7d67b" transform="rotate(144)"/>' + NCHAR(13) + NCHAR(10) + N'          <circle cy="-14" r="9" fill="#f7d67b" transform="rotate(216)"/>' + NCHAR(13) + NCHAR(10) + N'          <circle cy="-14" r="9" fill="#f7d67b" transform="rotate(288)"/>' + NCHAR(13) + NCHAR(10) + N'          <circle r="6" fill="#a8141c" stroke="#fff3c4" stroke-width="1.5"/>' + NCHAR(13) + NCHAR(10) + N'          <circle r="2" fill="#fff3c4"/>' + NCHAR(13) + NCHAR(10) + N'        </g>' + NCHAR(13) + NCHAR(10) + N'      </svg>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'      <div>' + NCHAR(13) + NCHAR(10) + N'        <span class="badge">Xuân Đinh Mùi &middot; 2027</span>' + NCHAR(13) + NCHAR(10) + N'      </div>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'      <p class="brand">StyleStore</p>' + NCHAR(13) + NCHAR(10) + N'      <h1 class="title" id="tet-title">Chúc Mừng Năm Mới</h1>' + NCHAR(13) + NCHAR(10) + N'      <p class="subtitle">An Khang Thịnh Vượng &middot; Vạn Sự Như Ý</p>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'      <div class="divider" aria-hidden="true">' + NCHAR(13) + NCHAR(10) + N'        <span>&#10022;</span>' + NCHAR(13) + NCHAR(10) + N'      </div>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'      <p class="wish">' + NCHAR(13) + NCHAR(10) + N'        Kính chúc quý khách cùng gia đình một năm mới bình an, dồi dào sức khỏe,' + NCHAR(13) + NCHAR(10) + N'        tài lộc sung túc và luôn rạng rỡ phong cách trong từng khoảnh khắc đầu xuân.' + NCHAR(13) + NCHAR(10) + N'      </p>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'      <!-- Khu vực Hái Lộc / Mã ưu đãi mẫu -->' + NCHAR(13) + NCHAR(10) + N'      <section class="lixi-box" aria-label="Lì xì đầu năm">' + NCHAR(13) + NCHAR(10) + N'        <button type="button" class="lixi-trigger" id="btn-lixi">' + NCHAR(13) + NCHAR(10) + N'          <span aria-hidden="true">&#129511;</span>' + NCHAR(13) + NCHAR(10) + N'          <span id="lixi-label">Mở lì xì &amp; hái lộc đầu xuân</span>' + NCHAR(13) + NCHAR(10) + N'        </button>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'        <div class="lixi-result" id="lixi-result">' + NCHAR(13) + NCHAR(10) + N'          <p class="lixi-blessing" id="wish-text">' + NCHAR(13) + NCHAR(10) + N'            Quẻ mẫu: Khai xuân thuận lợi — Rạng rỡ cả năm!' + NCHAR(13) + NCHAR(10) + N'          </p>' + NCHAR(13) + NCHAR(10) + N'          <div class="voucher-row">' + NCHAR(13) + NCHAR(10) + N'            <span class="voucher-pill" id="voucher-code">TET2027</span>' + NCHAR(13) + NCHAR(10) + N'            <button type="button" class="copy-btn" id="btn-copy">Sao chép mã</button>' + NCHAR(13) + NCHAR(10) + N'          </div>' + NCHAR(13) + NCHAR(10) + N'        </div>' + NCHAR(13) + NCHAR(10) + N'      </section>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'      <!-- Nút hành động -->' + NCHAR(13) + NCHAR(10) + N'      <div class="actions">' + NCHAR(13) + NCHAR(10) + N'        <a href="/products" class="cta-btn" id="btn-cta">' + NCHAR(13) + NCHAR(10) + N'          Khám phá BST Tết 2027' + NCHAR(13) + NCHAR(10) + N'          <span aria-hidden="true">&rarr;</span>' + NCHAR(13) + NCHAR(10) + N'        </a>' + NCHAR(13) + NCHAR(10) + N'        <div class="secondary-links">' + NCHAR(13) + NCHAR(10) + N'          <button type="button" class="link-btn" id="btn-dont-show">Không hiện lại hôm nay</button>' + NCHAR(13) + NCHAR(10) + N'          <button type="button" class="link-btn" id="btn-dismiss">Để sau</button>' + NCHAR(13) + NCHAR(10) + N'        </div>' + NCHAR(13) + NCHAR(10) + N'      </div>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'      <p class="hint-note">Chạm nền đỏ để bắn pháo hoa đầu năm</p>' + NCHAR(13) + NCHAR(10) + N'    </main>' + NCHAR(13) + NCHAR(10) + N'  </div>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'  <div class="toast" id="toast" role="status" aria-live="polite"></div>', CAST(N'' AS NVARCHAR(MAX)) + N':root {' + NCHAR(10) + N'  --bg-top: #7e1018;' + NCHAR(10) + N'  --bg-mid: #4e070c;' + NCHAR(10) + N'  --bg-deep: #240305;' + NCHAR(10) + N'  --card-a: #7a1018;' + NCHAR(10) + N'  --card-b: #48060b;' + NCHAR(10) + N'  --gold-bright: #fae3a2;' + NCHAR(10) + N'  --gold: #dfb258;' + NCHAR(10) + N'  --gold-deep: #a97321;' + NCHAR(10) + N'  --ivory: #fdf4e2;' + NCHAR(10) + N'  --muted: #e9cfa0;' + NCHAR(10) + N'  --line-gold: rgba(242, 206, 126, 0.38);' + NCHAR(10) + N'  --shadow-card: 0 28px 80px rgba(10, 0, 2, 0.65), 0 0 0 1px rgba(242, 206, 126, 0.2);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'*, *::before, *::after {' + NCHAR(10) + N'  box-sizing: border-box;' + NCHAR(10) + N'  margin: 0;' + NCHAR(10) + N'  padding: 0;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'html, body {' + NCHAR(10) + N'  width: 100%;' + NCHAR(10) + N'  min-height: 100%;' + NCHAR(10) + N'  overflow-x: hidden;' + NCHAR(10) + N'  background: radial-gradient(circle at 50% 18%, var(--bg-top) 0%, var(--bg-mid) 52%, var(--bg-deep) 100%);' + NCHAR(10) + N'  color: var(--ivory);' + NCHAR(10) + N'  font-family: "Segoe UI", system-ui, -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif;' + NCHAR(10) + N'  -webkit-font-smoothing: antialiased;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Nền hoa văn & lớp hiệu ứng */' + NCHAR(10) + N'.bg-glow {' + NCHAR(10) + N'  position: fixed;' + NCHAR(10) + N'  inset: 0;' + NCHAR(10) + N'  pointer-events: none;' + NCHAR(10) + N'  z-index: 0;' + NCHAR(10) + N'  background:' + NCHAR(10) + N'    radial-gradient(ellipse 60% 40% at 50% 0%, rgba(245, 206, 118, 0.16), transparent 70%),' + NCHAR(10) + N'    radial-gradient(circle at 12% 85%, rgba(217, 130, 42, 0.12), transparent 45%),' + NCHAR(10) + N'    radial-gradient(circle at 88% 80%, rgba(235, 168, 70, 0.1), transparent 45%);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.bg-pattern {' + NCHAR(10) + N'  position: fixed;' + NCHAR(10) + N'  inset: 0;' + NCHAR(10) + N'  pointer-events: none;' + NCHAR(10) + N'  z-index: 0;' + NCHAR(10) + N'  opacity: 0.09;' + NCHAR(10) + N'  background-image:' + NCHAR(10) + N'    radial-gradient(circle at 20px 20px, #f7d98b 1px, transparent 1.2px),' + NCHAR(10) + N'    radial-gradient(circle at 60px 60px, #f7d98b 1px, transparent 1.2px);' + NCHAR(10) + N'  background-size: 80px 80px;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'#fx-canvas {' + NCHAR(10) + N'  position: fixed;' + NCHAR(10) + N'  inset: 0;' + NCHAR(10) + N'  width: 100%;' + NCHAR(10) + N'  height: 100%;' + NCHAR(10) + N'  pointer-events: none;' + NCHAR(10) + N'  z-index: 2;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Cánh hoa mai rơi bằng CSS thuần (hoạt động cả khi không có JS) */' + NCHAR(10) + N'.css-petals {' + NCHAR(10) + N'  position: fixed;' + NCHAR(10) + N'  inset: 0;' + NCHAR(10) + N'  overflow: hidden;' + NCHAR(10) + N'  pointer-events: none;' + NCHAR(10) + N'  z-index: 1;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.petal {' + NCHAR(10) + N'  position: absolute;' + NCHAR(10) + N'  top: -8%;' + NCHAR(10) + N'  left: var(--x, 50%);' + NCHAR(10) + N'  width: var(--s, 11px);' + NCHAR(10) + N'  height: calc(var(--s, 11px) * 0.72);' + NCHAR(10) + N'  border-radius: 75% 0 75% 0;' + NCHAR(10) + N'  background: linear-gradient(135deg, #fff0ad 0%, #f3c653 55%, #d6962a 100%);' + NCHAR(10) + N'  box-shadow: 0 0 8px rgba(248, 211, 110, 0.45);' + NCHAR(10) + N'  opacity: 0;' + NCHAR(10) + N'  animation: petalFall var(--d, 11s) linear var(--delay, 0s) infinite;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.petal.peach {' + NCHAR(10) + N'  background: linear-gradient(135deg, #ffdce5 0%, #f79ab2 60%, #d86585 100%);' + NCHAR(10) + N'  box-shadow: 0 0 8px rgba(247, 154, 178, 0.4);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.petal:nth-child(1)  { --x: 6%;  --s: 11px; --d: 11s;   --delay: -1s;   --drift: 32px; }' + NCHAR(10) + N'.petal:nth-child(2)  { --x: 14%; --s: 9px;  --d: 13s;   --delay: -4s;   --drift: -26px; }' + NCHAR(10) + N'.petal:nth-child(3)  { --x: 23%; --s: 12px; --d: 10s;   --delay: -7s;   --drift: 24px; }' + NCHAR(10) + N'.petal:nth-child(4)  { --x: 34%; --s: 8px;  --d: 14s;   --delay: -2s;   --drift: 36px; }' + NCHAR(10) + N'.petal:nth-child(5)  { --x: 43%; --s: 10px; --d: 12s;   --delay: -9s;   --drift: -22px; }' + NCHAR(10) + N'.petal:nth-child(6)  { --x: 54%; --s: 13px; --d: 11.5s; --delay: -3s;   --drift: 30px; }' + NCHAR(10) + N'.petal:nth-child(7)  { --x: 63%; --s: 9px;  --d: 13.5s; --delay: -6s;   --drift: -34px; }' + NCHAR(10) + N'.petal:nth-child(8)  { --x: 72%; --s: 11px; --d: 10.5s; --delay: -8s;   --drift: 26px; }' + NCHAR(10) + N'.petal:nth-child(9)  { --x: 81%; --s: 8px;  --d: 12.5s; --delay: -5s;   --drift: -28px; }' + NCHAR(10) + N'.petal:nth-child(10) { --x: 90%; --s: 12px; --d: 11s;   --delay: -1.5s; --drift: -20px; }' + NCHAR(10) + N'.petal:nth-child(11) { --x: 95%; --s: 9px;  --d: 14.5s; --delay: -10s;  --drift: -30px; }' + NCHAR(10) + NCHAR(10) + N'@keyframes petalFall {' + NCHAR(10) + N'  0% {' + NCHAR(10) + N'    transform: translate3d(0, 0, 0) rotate(0deg);' + NCHAR(10) + N'    opacity: 0;' + NCHAR(10) + N'  }' + NCHAR(10) + N'  12% {' + NCHAR(10) + N'    opacity: 0.85;' + NCHAR(10) + N'  }' + NCHAR(10) + N'  50% {' + NCHAR(10) + N'    transform: translate3d(var(--drift, 28px), 52vh, 0) rotate(170deg);' + NCHAR(10) + N'  }' + NCHAR(10) + N'  88% {' + NCHAR(10) + N'    opacity: 0.75;' + NCHAR(10) + N'  }' + NCHAR(10) + N'  100% {' + NCHAR(10) + N'    transform: translate3d(calc(var(--drift, 28px) * -0.6), 112vh, 0) rotate(340deg);' + NCHAR(10) + N'    opacity: 0;' + NCHAR(10) + N'  }' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Đèn lồng treo 2 góc */' + NCHAR(10) + N'.lantern {' + NCHAR(10) + N'  position: fixed;' + NCHAR(10) + N'  top: -6px;' + NCHAR(10) + N'  width: clamp(46px, 6.2vw, 76px);' + NCHAR(10) + N'  z-index: 3;' + NCHAR(10) + N'  pointer-events: none;' + NCHAR(10) + N'  transform-origin: top center;' + NCHAR(10) + N'  filter: drop-shadow(0 12px 22px rgba(0, 0, 0, 0.45));' + NCHAR(10) + N'  animation: sway 4.8s ease-in-out infinite;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.lantern-left {' + NCHAR(10) + N'  left: clamp(8px, 4vw, 56px);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.lantern-right {' + NCHAR(10) + N'  right: clamp(8px, 4vw, 56px);' + NCHAR(10) + N'  animation-delay: -2.2s;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'@keyframes sway {' + NCHAR(10) + N'  0%, 100% { transform: rotate(-4deg); }' + NCHAR(10) + N'  50% { transform: rotate(4deg); }' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Khung căn giữa an toàn trên cả preview nhỏ */' + NCHAR(10) + N'.stage {' + NCHAR(10) + N'  position: relative;' + NCHAR(10) + N'  z-index: 4;' + NCHAR(10) + N'  display: flex;' + NCHAR(10) + N'  min-height: 100vh;' + NCHAR(10) + N'  min-height: 100dvh;' + NCHAR(10) + N'  padding: clamp(14px, 3vw, 28px);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.tet-card {' + NCHAR(10) + N'  position: relative;' + NCHAR(10) + N'  margin: auto;' + NCHAR(10) + N'  width: min(100%, 540px);' + NCHAR(10) + N'  border-radius: 22px;' + NCHAR(10) + N'  padding: clamp(24px, 4.5vw, 40px) clamp(20px, 4vw, 36px) clamp(20px, 3.5vw, 30px);' + NCHAR(10) + N'  text-align: center;' + NCHAR(10) + N'  background:' + NCHAR(10) + N'    radial-gradient(circle at 50% 0%, rgba(248, 206, 114, 0.14) 0%, transparent 56%),' + NCHAR(10) + N'    linear-gradient(165deg, var(--card-a) 0%, var(--card-b) 100%);' + NCHAR(10) + N'  border: 1px solid var(--line-gold);' + NCHAR(10) + N'  box-shadow: var(--shadow-card);' + NCHAR(10) + N'  overflow: hidden;' + NCHAR(10) + N'  animation: cardEnter 0.65s cubic-bezier(0.22, 1, 0.36, 1) both;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.tet-card::before {' + NCHAR(10) + N'  content: "";' + NCHAR(10) + N'  position: absolute;' + NCHAR(10) + N'  inset: 9px;' + NCHAR(10) + N'  border-radius: 15px;' + NCHAR(10) + N'  border: 1px solid rgba(247, 214, 134, 0.24);' + NCHAR(10) + N'  pointer-events: none;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'@keyframes cardEnter {' + NCHAR(10) + N'  from {' + NCHAR(10) + N'    opacity: 0;' + NCHAR(10) + N'    transform: translateY(16px) scale(0.97);' + NCHAR(10) + N'  }' + NCHAR(10) + N'  to {' + NCHAR(10) + N'    opacity: 1;' + NCHAR(10) + N'    transform: translateY(0) scale(1);' + NCHAR(10) + N'  }' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Hoạ tiết 4 góc khung */' + NCHAR(10) + N'.corner {' + NCHAR(10) + N'  position: absolute;' + NCHAR(10) + N'  width: 24px;' + NCHAR(10) + N'  height: 24px;' + NCHAR(10) + N'  pointer-events: none;' + NCHAR(10) + N'  opacity: 0.72;' + NCHAR(10) + N'}' + NCHAR(10) + N'.corner.tl { top: 13px; left: 13px; }' + NCHAR(10) + N'.corner.tr { top: 13px; right: 13px; transform: scaleX(-1); }' + NCHAR(10) + N'.corner.bl { bottom: 13px; left: 13px; transform: scaleY(-1); }' + NCHAR(10) + N'.corner.br { bottom: 13px; right: 13px; transform: scale(-1); }' + NCHAR(10) + NCHAR(10) + N'/* Nút đóng */' + NCHAR(10) + N'.close-btn {' + NCHAR(10) + N'  position: absolute;' + NCHAR(10) + N'  top: 16px;' + NCHAR(10) + N'  right: 16px;' + NCHAR(10) + N'  width: 34px;' + NCHAR(10) + N'  height: 34px;' + NCHAR(10) + N'  border-radius: 999px;' + NCHAR(10) + N'  border: 1px solid rgba(245, 215, 142, 0.35);' + NCHAR(10) + N'  background: rgba(36, 4, 7, 0.48);' + NCHAR(10) + N'  color: var(--gold-bright);' + NCHAR(10) + N'  font-size: 19px;' + NCHAR(10) + N'  line-height: 1;' + NCHAR(10) + N'  display: grid;' + NCHAR(10) + N'  place-items: center;' + NCHAR(10) + N'  cursor: pointer;' + NCHAR(10) + N'  z-index: 6;' + NCHAR(10) + N'  transition: background 0.2s ease, transform 0.2s ease;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.close-btn:hover {' + NCHAR(10) + N'  background: rgba(245, 215, 142, 0.2);' + NCHAR(10) + N'  transform: scale(1.06);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.close-btn:focus-visible,' + NCHAR(10) + N'button:focus-visible,' + NCHAR(10) + N'a:focus-visible {' + NCHAR(10) + N'  outline: 2px solid var(--gold-bright);' + NCHAR(10) + N'  outline-offset: 2px;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Header huy hiệu & thương hiệu */' + NCHAR(10) + N'.blossom-mark {' + NCHAR(10) + N'  width: 44px;' + NCHAR(10) + N'  height: 44px;' + NCHAR(10) + N'  margin: 0 auto 8px;' + NCHAR(10) + N'  filter: drop-shadow(0 0 12px rgba(248, 212, 118, 0.35));' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.badge {' + NCHAR(10) + N'  display: inline-flex;' + NCHAR(10) + N'  align-items: center;' + NCHAR(10) + N'  gap: 7px;' + NCHAR(10) + N'  padding: 5px 14px;' + NCHAR(10) + N'  border-radius: 999px;' + NCHAR(10) + N'  border: 1px solid rgba(245, 215, 142, 0.42);' + NCHAR(10) + N'  background: rgba(42, 5, 8, 0.45);' + NCHAR(10) + N'  color: var(--gold-bright);' + NCHAR(10) + N'  font-size: 11px;' + NCHAR(10) + N'  font-weight: 600;' + NCHAR(10) + N'  letter-spacing: 0.14em;' + NCHAR(10) + N'  text-transform: uppercase;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.brand {' + NCHAR(10) + N'  margin-top: 10px;' + NCHAR(10) + N'  font-size: 12px;' + NCHAR(10) + N'  letter-spacing: 0.26em;' + NCHAR(10) + N'  text-transform: uppercase;' + NCHAR(10) + N'  color: var(--muted);' + NCHAR(10) + N'  opacity: 0.9;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Tiêu đề chính ánh kim */' + NCHAR(10) + N'.title {' + NCHAR(10) + N'  margin-top: 8px;' + NCHAR(10) + N'  font-family: Georgia, "Times New Roman", serif;' + NCHAR(10) + N'  font-size: clamp(28px, 6.2vw, 44px);' + NCHAR(10) + N'  font-weight: 700;' + NCHAR(10) + N'  line-height: 1.15;' + NCHAR(10) + N'  background: linear-gradient(120deg, #fff4cb 10%, #efc463 38%, #fff8dd 52%, #cf9532 82%, #fae29f 100%);' + NCHAR(10) + N'  background-size: 220% auto;' + NCHAR(10) + N'  -webkit-background-clip: text;' + NCHAR(10) + N'  background-clip: text;' + NCHAR(10) + N'  color: transparent;' + NCHAR(10) + N'  animation: goldShimmer 5.5s linear infinite;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'@keyframes goldShimmer {' + NCHAR(10) + N'  to { background-position: 220% center; }' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.subtitle {' + NCHAR(10) + N'  margin-top: 8px;' + NCHAR(10) + N'  font-size: clamp(13px, 2.7vw, 15px);' + NCHAR(10) + N'  font-weight: 500;' + NCHAR(10) + N'  letter-spacing: 0.08em;' + NCHAR(10) + N'  color: var(--gold-bright);' + NCHAR(10) + N'  text-transform: uppercase;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.divider {' + NCHAR(10) + N'  display: flex;' + NCHAR(10) + N'  align-items: center;' + NCHAR(10) + N'  justify-content: center;' + NCHAR(10) + N'  gap: 10px;' + NCHAR(10) + N'  margin: 14px auto;' + NCHAR(10) + N'  width: 68%;' + NCHAR(10) + N'  color: var(--gold);' + NCHAR(10) + N'  opacity: 0.72;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.divider::before,' + NCHAR(10) + N'.divider::after {' + NCHAR(10) + N'  content: "";' + NCHAR(10) + N'  flex: 1;' + NCHAR(10) + N'  height: 1px;' + NCHAR(10) + N'  background: linear-gradient(90deg, transparent, var(--gold), transparent);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.wish {' + NCHAR(10) + N'  max-width: 440px;' + NCHAR(10) + N'  margin: 0 auto;' + NCHAR(10) + N'  font-size: clamp(13.5px, 2.8vw, 15px);' + NCHAR(10) + N'  line-height: 1.65;' + NCHAR(10) + N'  color: var(--ivory);' + NCHAR(10) + N'  opacity: 0.94;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Hộp Lì xì / Ưu đãi đầu xuân */' + NCHAR(10) + N'.lixi-box {' + NCHAR(10) + N'  margin-top: 18px;' + NCHAR(10) + N'  padding: 14px 16px;' + NCHAR(10) + N'  border-radius: 16px;' + NCHAR(10) + N'  background: rgba(34, 3, 6, 0.42);' + NCHAR(10) + N'  border: 1px dashed rgba(245, 215, 142, 0.45);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.lixi-trigger {' + NCHAR(10) + N'  display: inline-flex;' + NCHAR(10) + N'  align-items: center;' + NCHAR(10) + N'  justify-content: center;' + NCHAR(10) + N'  gap: 9px;' + NCHAR(10) + N'  width: 100%;' + NCHAR(10) + N'  padding: 11px 16px;' + NCHAR(10) + N'  border-radius: 12px;' + NCHAR(10) + N'  border: 1px solid rgba(248, 216, 134, 0.48);' + NCHAR(10) + N'  background: linear-gradient(135deg, #a61620 0%, #7d0c14 100%);' + NCHAR(10) + N'  color: var(--gold-bright);' + NCHAR(10) + N'  font-size: 14px;' + NCHAR(10) + N'  font-weight: 600;' + NCHAR(10) + N'  letter-spacing: 0.02em;' + NCHAR(10) + N'  cursor: pointer;' + NCHAR(10) + N'  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.lixi-trigger:hover {' + NCHAR(10) + N'  transform: translateY(-1px);' + NCHAR(10) + N'  border-color: var(--gold-bright);' + NCHAR(10) + N'  box-shadow: 0 8px 22px rgba(212, 160, 58, 0.24);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.lixi-result {' + NCHAR(10) + N'  margin-top: 12px;' + NCHAR(10) + N'  padding-top: 12px;' + NCHAR(10) + N'  border-top: 1px solid rgba(245, 215, 142, 0.2);' + NCHAR(10) + N'  display: flex;' + NCHAR(10) + N'  flex-direction: column;' + NCHAR(10) + N'  align-items: center;' + NCHAR(10) + N'  gap: 8px;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.lixi-result.hidden {' + NCHAR(10) + N'  display: none;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.lixi-blessing {' + NCHAR(10) + N'  font-size: 13px;' + NCHAR(10) + N'  color: var(--muted);' + NCHAR(10) + N'  font-style: italic;' + NCHAR(10) + N'  line-height: 1.45;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.voucher-row {' + NCHAR(10) + N'  display: flex;' + NCHAR(10) + N'  flex-wrap: wrap;' + NCHAR(10) + N'  align-items: center;' + NCHAR(10) + N'  justify-content: center;' + NCHAR(10) + N'  gap: 8px;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.voucher-pill {' + NCHAR(10) + N'  padding: 6px 14px;' + NCHAR(10) + N'  border-radius: 8px;' + NCHAR(10) + N'  background: rgba(245, 215, 142, 0.13);' + NCHAR(10) + N'  border: 1px solid rgba(245, 215, 142, 0.45);' + NCHAR(10) + N'  color: var(--gold-bright);' + NCHAR(10) + N'  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;' + NCHAR(10) + N'  font-size: 14px;' + NCHAR(10) + N'  font-weight: 700;' + NCHAR(10) + N'  letter-spacing: 0.08em;' + NCHAR(10) + N'  user-select: all;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.copy-btn {' + NCHAR(10) + N'  padding: 7px 12px;' + NCHAR(10) + N'  border-radius: 8px;' + NCHAR(10) + N'  border: 1px solid rgba(245, 215, 142, 0.4);' + NCHAR(10) + N'  background: rgba(255, 244, 214, 0.08);' + NCHAR(10) + N'  color: var(--ivory);' + NCHAR(10) + N'  font-size: 12.5px;' + NCHAR(10) + N'  font-weight: 600;' + NCHAR(10) + N'  cursor: pointer;' + NCHAR(10) + N'  transition: background 0.2s ease;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.copy-btn:hover {' + NCHAR(10) + N'  background: rgba(245, 215, 142, 0.2);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Nút hành động chính */' + NCHAR(10) + N'.actions {' + NCHAR(10) + N'  margin-top: 20px;' + NCHAR(10) + N'  display: flex;' + NCHAR(10) + N'  flex-direction: column;' + NCHAR(10) + N'  align-items: center;' + NCHAR(10) + N'  gap: 10px;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.cta-btn {' + NCHAR(10) + N'  display: inline-flex;' + NCHAR(10) + N'  align-items: center;' + NCHAR(10) + N'  justify-content: center;' + NCHAR(10) + N'  gap: 8px;' + NCHAR(10) + N'  width: 100%;' + NCHAR(10) + N'  padding: 13px 22px;' + NCHAR(10) + N'  border-radius: 12px;' + NCHAR(10) + N'  border: none;' + NCHAR(10) + N'  background: linear-gradient(135deg, #f8df98 0%, #dda945 55%, #bf8526 100%);' + NCHAR(10) + N'  color: #360407;' + NCHAR(10) + N'  font-size: 15px;' + NCHAR(10) + N'  font-weight: 700;' + NCHAR(10) + N'  letter-spacing: 0.02em;' + NCHAR(10) + N'  text-decoration: none;' + NCHAR(10) + N'  cursor: pointer;' + NCHAR(10) + N'  box-shadow: 0 10px 26px rgba(14, 0, 2, 0.38);' + NCHAR(10) + N'  transition: transform 0.2s ease, filter 0.2s ease;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.cta-btn:hover {' + NCHAR(10) + N'  transform: translateY(-1px);' + NCHAR(10) + N'  filter: brightness(1.06);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.secondary-links {' + NCHAR(10) + N'  display: flex;' + NCHAR(10) + N'  flex-wrap: wrap;' + NCHAR(10) + N'  align-items: center;' + NCHAR(10) + N'  justify-content: center;' + NCHAR(10) + N'  gap: 14px;' + NCHAR(10) + N'  margin-top: 2px;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.link-btn {' + NCHAR(10) + N'  background: none;' + NCHAR(10) + N'  border: none;' + NCHAR(10) + N'  color: var(--muted);' + NCHAR(10) + N'  font-size: 12.5px;' + NCHAR(10) + N'  cursor: pointer;' + NCHAR(10) + N'  text-decoration: underline;' + NCHAR(10) + N'  text-underline-offset: 3px;' + NCHAR(10) + N'  text-decoration-color: rgba(233, 207, 160, 0.45);' + NCHAR(10) + N'  transition: color 0.2s ease;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.link-btn:hover {' + NCHAR(10) + N'  color: var(--gold-bright);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.hint-note {' + NCHAR(10) + N'  margin-top: 12px;' + NCHAR(10) + N'  font-size: 11px;' + NCHAR(10) + N'  color: rgba(233, 207, 160, 0.65);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Toast thông báo copy / thao tác */' + NCHAR(10) + N'.toast {' + NCHAR(10) + N'  position: fixed;' + NCHAR(10) + N'  left: 50%;' + NCHAR(10) + N'  bottom: 20px;' + NCHAR(10) + N'  transform: translate(-50%, 20px);' + NCHAR(10) + N'  padding: 9px 16px;' + NCHAR(10) + N'  border-radius: 999px;' + NCHAR(10) + N'  background: rgba(34, 4, 7, 0.94);' + NCHAR(10) + N'  border: 1px solid rgba(245, 215, 142, 0.5);' + NCHAR(10) + N'  color: var(--gold-bright);' + NCHAR(10) + N'  font-size: 13px;' + NCHAR(10) + N'  font-weight: 500;' + NCHAR(10) + N'  opacity: 0;' + NCHAR(10) + N'  pointer-events: none;' + NCHAR(10) + N'  z-index: 20;' + NCHAR(10) + N'  transition: opacity 0.25s ease, transform 0.25s ease;' + NCHAR(10) + N'  max-width: calc(100% - 32px);' + NCHAR(10) + N'  text-align: center;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.toast.show {' + NCHAR(10) + N'  opacity: 1;' + NCHAR(10) + N'  transform: translate(-50%, 0);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Responsive màn hình hẹp (mobile / khung preview Admin) */' + NCHAR(10) + N'@media (max-width: 480px) {' + NCHAR(10) + N'  .lantern {' + NCHAR(10) + N'    width: 42px;' + NCHAR(10) + N'    opacity: 0.9;' + NCHAR(10) + N'  }' + NCHAR(10) + N'  .lantern-left { left: 4px; }' + NCHAR(10) + N'  .lantern-right { right: 4px; }' + NCHAR(10) + N'  .tet-card {' + NCHAR(10) + N'    border-radius: 18px;' + NCHAR(10) + N'    padding: 22px 18px 18px;' + NCHAR(10) + N'  }' + NCHAR(10) + N'  .tet-card::before { inset: 7px; border-radius: 12px; }' + NCHAR(10) + N'  .close-btn { top: 12px; right: 12px; width: 30px; height: 30px; font-size: 17px; }' + NCHAR(10) + N'  .blossom-mark { width: 36px; height: 36px; }' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Tôn trọng cài đặt giảm chuyển động */' + NCHAR(10) + N'@media (prefers-reduced-motion: reduce) {' + NCHAR(10) + N'  .petal, .lantern, .title, .tet-card {' + NCHAR(10) + N'    animation: none !important;' + NCHAR(10) + N'  }' + NCHAR(10) + N'  .css-petals {' + NCHAR(10) + N'    display: none;' + NCHAR(10) + N'  }' + NCHAR(10) + N'  .title {' + NCHAR(10) + N'    color: var(--gold-bright);' + NCHAR(10) + N'    background: none;' + NCHAR(10) + N'  }' + NCHAR(10) + N'}', 'HOME_ONLY', 'ONCE_PER_SESSION', 0, 10, NULL, NULL, '2026-12-19T02:24:14.1654698', '2026-12-19T02:46:46.6524477', CAST(N'' AS NVARCHAR(MAX)) + N'(function () {' + NCHAR(10) + N'  "use strict";' + NCHAR(10) + NCHAR(10) + N'  /* Chỉnh nhanh nội dung tại đây */' + NCHAR(10) + N'  var CONFIG = {' + NCHAR(10) + N'    ctaUrl: "/products",' + NCHAR(10) + N'    voucherCode: "TET2027",' + NCHAR(10) + N'    wishes: [' + NCHAR(10) + N'      "Tài lộc dồi dào — Công việc hanh thông, bứt phá mọi dự định!",' + NCHAR(10) + N'      "An khang viên mãn — Gia đình sum vầy, vạn sự bình an!",' + NCHAR(10) + N'      "Khai xuân rạng rỡ — Phong cách tự tin, gặp nhiều may mắn!",' + NCHAR(10) + N'      "Mã đáo thành công — Sức khỏe dẻo dai, phúc lộc đầy nhà!"' + NCHAR(10) + N'    ]' + NCHAR(10) + N'  };' + NCHAR(10) + NCHAR(10) + N'  var reducedMotion =' + NCHAR(10) + N'    window.matchMedia &&' + NCHAR(10) + N'    window.matchMedia("(prefers-reduced-motion: reduce)").matches;' + NCHAR(10) + NCHAR(10) + N'  var btnClose = document.getElementById("btn-close");' + NCHAR(10) + N'  var btnDismiss = document.getElementById("btn-dismiss");' + NCHAR(10) + N'  var btnDontShow = document.getElementById("btn-dont-show");' + NCHAR(10) + N'  var btnCta = document.getElementById("btn-cta");' + NCHAR(10) + N'  var btnLixi = document.getElementById("btn-lixi");' + NCHAR(10) + N'  var lixiLabel = document.getElementById("lixi-label");' + NCHAR(10) + N'  var lixiResult = document.getElementById("lixi-result");' + NCHAR(10) + N'  var wishText = document.getElementById("wish-text");' + NCHAR(10) + N'  var voucherEl = document.getElementById("voucher-code");' + NCHAR(10) + N'  var btnCopy = document.getElementById("btn-copy");' + NCHAR(10) + N'  var toast = document.getElementById("toast");' + NCHAR(10) + NCHAR(10) + N'  /* Ẩn kết quả lì xì ban đầu khi JS hoạt động để tạo hiệu ứng bấm mở */' + NCHAR(10) + N'  if (lixiResult) lixiResult.classList.add("hidden");' + NCHAR(10) + N'  if (voucherEl) voucherEl.textContent = CONFIG.voucherCode;' + NCHAR(10) + N'  if (btnCta) btnCta.setAttribute("href", CONFIG.ctaUrl);' + NCHAR(10) + NCHAR(10) + N'  var toastTimer = null;' + NCHAR(10) + N'  function showToast(message) {' + NCHAR(10) + N'    if (!toast) return;' + NCHAR(10) + N'    toast.textContent = message;' + NCHAR(10) + N'    toast.classList.add("show");' + NCHAR(10) + N'    clearTimeout(toastTimer);' + NCHAR(10) + N'    toastTimer = setTimeout(function () {' + NCHAR(10) + N'      toast.classList.remove("show");' + NCHAR(10) + N'    }, 2200);' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  /* Giao tiếp với trang chủ StyleStore qua postMessage */' + NCHAR(10) + N'  function sendToParent(type, payload) {' + NCHAR(10) + N'    try {' + NCHAR(10) + N'      if (window.parent && window.parent !== window) {' + NCHAR(10) + N'        window.parent.postMessage(Object.assign({ type: type }, payload || {}), "*");' + NCHAR(10) + N'        return true;' + NCHAR(10) + N'      }' + NCHAR(10) + N'    } catch (err) {' + NCHAR(10) + N'      /* Bỏ qua nếu iframe chặn */' + NCHAR(10) + N'    }' + NCHAR(10) + N'    return false;' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  function handleClose(actionType) {' + NCHAR(10) + N'    var sent = sendToParent(actionType);' + NCHAR(10) + N'    if (!sent) {' + NCHAR(10) + N'      showToast(' + NCHAR(10) + N'        actionType === "SEASONAL_DONT_SHOW_TODAY"' + NCHAR(10) + N'          ? "Đã gửi tín hiệu: Không hiện lại hôm nay"' + NCHAR(10) + N'          : "Đã gửi tín hiệu: Đóng thông báo"' + NCHAR(10) + N'      );' + NCHAR(10) + N'    }' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  if (btnClose) btnClose.addEventListener("click", function () { handleClose("SEASONAL_CLOSE"); });' + NCHAR(10) + N'  if (btnDismiss) btnDismiss.addEventListener("click", function () { handleClose("SEASONAL_CLOSE"); });' + NCHAR(10) + N'  if (btnDontShow) {' + NCHAR(10) + N'    btnDontShow.addEventListener("click", function () {' + NCHAR(10) + N'      handleClose("SEASONAL_DONT_SHOW_TODAY");' + NCHAR(10) + N'    });' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  if (btnCta) {' + NCHAR(10) + N'    btnCta.addEventListener("click", function (e) {' + NCHAR(10) + N'      var sent = sendToParent("SEASONAL_CTA", { url: CONFIG.ctaUrl });' + NCHAR(10) + N'      if (sent) {' + NCHAR(10) + N'        e.preventDefault();' + NCHAR(10) + N'      }' + NCHAR(10) + N'    });' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  document.addEventListener("keydown", function (e) {' + NCHAR(10) + N'    if (e.key === "Escape") handleClose("SEASONAL_CLOSE");' + NCHAR(10) + N'  });' + NCHAR(10) + NCHAR(10) + N'  /* Mở lì xì / gieo lời chúc ngẫu nhiên */' + NCHAR(10) + N'  var lastWishIndex = -1;' + NCHAR(10) + N'  if (btnLixi) {' + NCHAR(10) + N'    btnLixi.addEventListener("click", function () {' + NCHAR(10) + N'      var idx = Math.floor(Math.random() * CONFIG.wishes.length);' + NCHAR(10) + N'      if (CONFIG.wishes.length > 1 && idx === lastWishIndex) {' + NCHAR(10) + N'        idx = (idx + 1) % CONFIG.wishes.length;' + NCHAR(10) + N'      }' + NCHAR(10) + N'      lastWishIndex = idx;' + NCHAR(10) + N'      if (wishText) wishText.textContent = CONFIG.wishes[idx];' + NCHAR(10) + N'      if (lixiResult) lixiResult.classList.remove("hidden");' + NCHAR(10) + N'      if (lixiLabel) lixiLabel.textContent = "Hái thêm lời chúc khác";' + NCHAR(10) + NCHAR(10) + N'      var rect = btnLixi.getBoundingClientRect();' + NCHAR(10) + N'      spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 34);' + NCHAR(10) + N'      showToast("Chúc mừng năm mới Đinh Mùi 2027!");' + NCHAR(10) + N'    });' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  /* Sao chép mã ưu đãi (có fallback cho iframe sandbox) */' + NCHAR(10) + N'  function copyText(text) {' + NCHAR(10) + N'    if (navigator.clipboard && navigator.clipboard.writeText) {' + NCHAR(10) + N'      return navigator.clipboard.writeText(text).then(' + NCHAR(10) + N'        function () { return true; },' + NCHAR(10) + N'        function () { return legacyCopy(text); }' + NCHAR(10) + N'      );' + NCHAR(10) + N'    }' + NCHAR(10) + N'    return Promise.resolve(legacyCopy(text));' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  function legacyCopy(text) {' + NCHAR(10) + N'    try {' + NCHAR(10) + N'      var ta = document.createElement("textarea");' + NCHAR(10) + N'      ta.value = text;' + NCHAR(10) + N'      ta.setAttribute("readonly", "");' + NCHAR(10) + N'      ta.style.position = "fixed";' + NCHAR(10) + N'      ta.style.opacity = "0";' + NCHAR(10) + N'      document.body.appendChild(ta);' + NCHAR(10) + N'      ta.select();' + NCHAR(10) + N'      var ok = document.execCommand("copy");' + NCHAR(10) + N'      document.body.removeChild(ta);' + NCHAR(10) + N'      return ok;' + NCHAR(10) + N'    } catch (err) {' + NCHAR(10) + N'      return false;' + NCHAR(10) + N'    }' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  if (btnCopy) {' + NCHAR(10) + N'    btnCopy.addEventListener("click", function () {' + NCHAR(10) + N'      copyText(CONFIG.voucherCode).then(function (ok) {' + NCHAR(10) + N'        showToast(' + NCHAR(10) + N'          ok' + NCHAR(10) + N'            ? "Đã sao chép mã: " + CONFIG.voucherCode' + NCHAR(10) + N'            : "Chọn và copy mã: " + CONFIG.voucherCode' + NCHAR(10) + N'        );' + NCHAR(10) + N'      });' + NCHAR(10) + N'    });' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  /* Pháo hoa vàng nhẹ trên canvas */' + NCHAR(10) + N'  var canvas = document.getElementById("fx-canvas");' + NCHAR(10) + N'  var ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;' + NCHAR(10) + N'  var particles = [];' + NCHAR(10) + N'  var w = 0;' + NCHAR(10) + N'  var h = 0;' + NCHAR(10) + N'  var rafId = null;' + NCHAR(10) + NCHAR(10) + N'  function resizeCanvas() {' + NCHAR(10) + N'    if (!canvas || !ctx) return;' + NCHAR(10) + N'    var dpr = Math.min(window.devicePixelRatio || 1, 2);' + NCHAR(10) + N'    w = window.innerWidth;' + NCHAR(10) + N'    h = window.innerHeight;' + NCHAR(10) + N'    canvas.width = Math.floor(w * dpr);' + NCHAR(10) + N'    canvas.height = Math.floor(h * dpr);' + NCHAR(10) + N'    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  function spawnBurst(x, y, count) {' + NCHAR(10) + N'    if (!ctx || reducedMotion) return;' + NCHAR(10) + N'    var colors = ["#fff4c2", "#f6c95e", "#ff9e7d", "#ffd884", "#f9b4c4"];' + NCHAR(10) + N'    for (var i = 0; i < count; i++) {' + NCHAR(10) + N'      var angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;' + NCHAR(10) + N'      var speed = 1.6 + Math.random() * 4.2;' + NCHAR(10) + N'      particles.push({' + NCHAR(10) + N'        x: x,' + NCHAR(10) + N'        y: y,' + NCHAR(10) + N'        vx: Math.cos(angle) * speed,' + NCHAR(10) + N'        vy: Math.sin(angle) * speed - 0.6,' + NCHAR(10) + N'        life: 1,' + NCHAR(10) + N'        decay: 0.014 + Math.random() * 0.016,' + NCHAR(10) + N'        size: 1.8 + Math.random() * 2.4,' + NCHAR(10) + N'        color: colors[Math.floor(Math.random() * colors.length)]' + NCHAR(10) + N'      });' + NCHAR(10) + N'    }' + NCHAR(10) + N'    if (particles.length > 220) {' + NCHAR(10) + N'      particles.splice(0, particles.length - 220);' + NCHAR(10) + N'    }' + NCHAR(10) + N'    if (!rafId) loop();' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  function loop() {' + NCHAR(10) + N'    if (!ctx) return;' + NCHAR(10) + N'    ctx.clearRect(0, 0, w, h);' + NCHAR(10) + N'    for (var i = particles.length - 1; i >= 0; i--) {' + NCHAR(10) + N'      var p = particles[i];' + NCHAR(10) + N'      p.x += p.vx;' + NCHAR(10) + N'      p.y += p.vy;' + NCHAR(10) + N'      p.vy += 0.07;' + NCHAR(10) + N'      p.vx *= 0.985;' + NCHAR(10) + N'      p.life -= p.decay;' + NCHAR(10) + N'      if (p.life <= 0) {' + NCHAR(10) + N'        particles.splice(i, 1);' + NCHAR(10) + N'        continue;' + NCHAR(10) + N'      }' + NCHAR(10) + N'      ctx.globalAlpha = Math.max(0, p.life);' + NCHAR(10) + N'      ctx.fillStyle = p.color;' + NCHAR(10) + N'      ctx.beginPath();' + NCHAR(10) + N'      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);' + NCHAR(10) + N'      ctx.fill();' + NCHAR(10) + N'    }' + NCHAR(10) + N'    ctx.globalAlpha = 1;' + NCHAR(10) + N'    if (particles.length > 0) {' + NCHAR(10) + N'      rafId = requestAnimationFrame(loop);' + NCHAR(10) + N'    } else {' + NCHAR(10) + N'      rafId = null;' + NCHAR(10) + N'    }' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  if (canvas && ctx && !reducedMotion) {' + NCHAR(10) + N'    resizeCanvas();' + NCHAR(10) + N'    window.addEventListener("resize", resizeCanvas);' + NCHAR(10) + NCHAR(10) + N'    document.addEventListener("click", function (e) {' + NCHAR(10) + N'      if (e.target && e.target.closest && e.target.closest("button, a, .tet-card")) return;' + NCHAR(10) + N'      spawnBurst(e.clientX, e.clientY, 26);' + NCHAR(10) + N'    });' + NCHAR(10) + NCHAR(10) + N'    /* Bắn 2 pháo hoa nhẹ khi mới mở */' + NCHAR(10) + N'    setTimeout(function () { spawnBurst(w * 0.22, h * 0.28, 22); }, 300);' + NCHAR(10) + N'    setTimeout(function () { spawnBurst(w * 0.78, h * 0.26, 22); }, 650);' + NCHAR(10) + N'  }' + NCHAR(10) + N'})();', 'FULLSCREEN');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Site_Announcements] WHERE [id] = 5)
    INSERT INTO [dbo].[Site_Announcements] ([id], [name], [render_mode], [theme_preset], [badge_text], [title], [subtitle], [message], [image_url], [cta_label], [cta_url], [effect_type], [custom_html], [custom_css], [display_scope], [display_frequency], [is_active], [priority], [starts_at], [ends_at], [created_at], [updated_at], [custom_js], [popup_size]) VALUES (5, N'CHÚC MỪNG NĂM MỚI', 'CUSTOM_CODE', 'TET', NULL, N'CHÚC MỪNG NĂM MỚI', NULL, NULL, NULL, NULL, NULL, 'NONE', CAST(N'' AS NVARCHAR(MAX)) + N'<div class="bg-glow" aria-hidden="true"></div>' + NCHAR(13) + NCHAR(10) + N'  <div class="bg-sunburst" aria-hidden="true"></div>' + NCHAR(13) + NCHAR(10) + N'  <div class="bg-pattern" aria-hidden="true"></div>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'  <!-- Cánh hoa mai & hoa đào rơi bằng CSS thuần -->' + NCHAR(13) + NCHAR(10) + N'  <div class="css-petals" aria-hidden="true">' + NCHAR(13) + NCHAR(10) + N'    <span class="petal"></span>' + NCHAR(13) + NCHAR(10) + N'    <span class="petal peach"></span>' + NCHAR(13) + NCHAR(10) + N'    <span class="petal"></span>' + NCHAR(13) + NCHAR(10) + N'    <span class="petal"></span>' + NCHAR(13) + NCHAR(10) + N'    <span class="petal peach"></span>' + NCHAR(13) + NCHAR(10) + N'    <span class="petal"></span>' + NCHAR(13) + NCHAR(10) + N'    <span class="petal peach"></span>' + NCHAR(13) + NCHAR(10) + N'    <span class="petal"></span>' + NCHAR(13) + NCHAR(10) + N'    <span class="petal"></span>' + NCHAR(13) + NCHAR(10) + N'    <span class="petal peach"></span>' + NCHAR(13) + NCHAR(10) + N'    <span class="petal"></span>' + NCHAR(13) + NCHAR(10) + N'    <span class="petal"></span>' + NCHAR(13) + NCHAR(10) + N'  </div>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'  <!-- Canvas pháo hoa vàng (JS) -->' + NCHAR(13) + NCHAR(10) + N'  <canvas id="fx-canvas" aria-hidden="true"></canvas>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'  <!-- Đèn lồng treo 2 góc -->' + NCHAR(13) + NCHAR(10) + N'  <svg class="lantern lantern-left" viewBox="0 0 80 150" fill="none" aria-hidden="true">' + NCHAR(13) + NCHAR(10) + N'    <line x1="40" y1="0" x2="40" y2="26" stroke="#e9bf63" stroke-width="2.5"/>' + NCHAR(13) + NCHAR(10) + N'    <rect x="27" y="24" width="26" height="8" rx="3" fill="url(#goldCapL)"/>' + NCHAR(13) + NCHAR(10) + N'    <ellipse cx="40" cy="64" rx="28" ry="34" fill="url(#lanternBodyL)" stroke="#f2c464" stroke-width="1.2"/>' + NCHAR(13) + NCHAR(10) + N'    <ellipse cx="40" cy="64" rx="18" ry="33" stroke="#f7cf78" stroke-opacity="0.45" stroke-width="1"/>' + NCHAR(13) + NCHAR(10) + N'    <ellipse cx="40" cy="64" rx="8" ry="33" stroke="#f7cf78" stroke-opacity="0.4" stroke-width="1"/>' + NCHAR(13) + NCHAR(10) + N'    <rect x="28" y="96" width="24" height="8" rx="3" fill="url(#goldCapL)"/>' + NCHAR(13) + NCHAR(10) + N'    <line x1="40" y1="104" x2="40" y2="142" stroke="#f1c568" stroke-width="3"/>' + NCHAR(13) + NCHAR(10) + N'    <line x1="36" y1="104" x2="34" y2="136" stroke="#d53c34" stroke-width="2"/>' + NCHAR(13) + NCHAR(10) + N'    <line x1="44" y1="104" x2="46" y2="136" stroke="#d53c34" stroke-width="2"/>' + NCHAR(13) + NCHAR(10) + N'    <defs>' + NCHAR(13) + NCHAR(10) + N'      <radialGradient id="lanternBodyL" cx="50%" cy="38%" r="60%">' + NCHAR(13) + NCHAR(10) + N'        <stop offset="0%" stop-color="#f25036"/>' + NCHAR(13) + NCHAR(10) + N'        <stop offset="65%" stop-color="#b4171c"/>' + NCHAR(13) + NCHAR(10) + N'        <stop offset="100%" stop-color="#6b090e"/>' + NCHAR(13) + NCHAR(10) + N'      </radialGradient>' + NCHAR(13) + NCHAR(10) + N'      <linearGradient id="goldCapL" x1="0" y1="0" x2="1" y2="0">' + NCHAR(13) + NCHAR(10) + N'        <stop offset="0%" stop-color="#a8701f"/>' + NCHAR(13) + NCHAR(10) + N'        <stop offset="50%" stop-color="#fbe39c"/>' + NCHAR(13) + NCHAR(10) + N'        <stop offset="100%" stop-color="#9e6619"/>' + NCHAR(13) + NCHAR(10) + N'      </linearGradient>' + NCHAR(13) + NCHAR(10) + N'    </defs>' + NCHAR(13) + NCHAR(10) + N'  </svg>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'  <svg class="lantern lantern-right" viewBox="0 0 80 150" fill="none" aria-hidden="true">' + NCHAR(13) + NCHAR(10) + N'    <line x1="40" y1="0" x2="40" y2="26" stroke="#e9bf63" stroke-width="2.5"/>' + NCHAR(13) + NCHAR(10) + N'    <rect x="27" y="24" width="26" height="8" rx="3" fill="url(#goldCapR)"/>' + NCHAR(13) + NCHAR(10) + N'    <ellipse cx="40" cy="64" rx="28" ry="34" fill="url(#lanternBodyR)" stroke="#f2c464" stroke-width="1.2"/>' + NCHAR(13) + NCHAR(10) + N'    <ellipse cx="40" cy="64" rx="18" ry="33" stroke="#f7cf78" stroke-opacity="0.45" stroke-width="1"/>' + NCHAR(13) + NCHAR(10) + N'    <ellipse cx="40" cy="64" rx="8" ry="33" stroke="#f7cf78" stroke-opacity="0.4" stroke-width="1"/>' + NCHAR(13) + NCHAR(10) + N'    <rect x="28" y="96" width="24" height="8" rx="3" fill="url(#goldCapR)"/>' + NCHAR(13) + NCHAR(10) + N'    <line x1="40" y1="104" x2="40" y2="142" stroke="#f1c568" stroke-width="3"/>' + NCHAR(13) + NCHAR(10) + N'    <line x1="36" y1="104" x2="34" y2="136" stroke="#d53c34" stroke-width="2"/>' + NCHAR(13) + NCHAR(10) + N'    <line x1="44" y1="104" x2="46" y2="136" stroke="#d53c34" stroke-width="2"/>' + NCHAR(13) + NCHAR(10) + N'    <defs>' + NCHAR(13) + NCHAR(10) + N'      <radialGradient id="lanternBodyR" cx="50%" cy="38%" r="60%">' + NCHAR(13) + NCHAR(10) + N'        <stop offset="0%" stop-color="#f25036"/>' + NCHAR(13) + NCHAR(10) + N'        <stop offset="65%" stop-color="#b4171c"/>' + NCHAR(13) + NCHAR(10) + N'        <stop offset="100%" stop-color="#6b090e"/>' + NCHAR(13) + NCHAR(10) + N'      </radialGradient>' + NCHAR(13) + NCHAR(10) + N'      <linearGradient id="goldCapR" x1="0" y1="0" x2="1" y2="0">' + NCHAR(13) + NCHAR(10) + N'        <stop offset="0%" stop-color="#a8701f"/>' + NCHAR(13) + NCHAR(10) + N'        <stop offset="50%" stop-color="#fbe39c"/>' + NCHAR(13) + NCHAR(10) + N'        <stop offset="100%" stop-color="#9e6619"/>' + NCHAR(13) + NCHAR(10) + N'      </linearGradient>' + NCHAR(13) + NCHAR(10) + N'    </defs>' + NCHAR(13) + NCHAR(10) + N'  </svg>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'  <!-- Câu đối Tết 2 bên (chỉ hiện trên màn hình rộng >= 920px) -->' + NCHAR(13) + NCHAR(10) + N'  <aside class="couplet couplet-left" aria-hidden="true">' + NCHAR(13) + NCHAR(10) + N'    <span class="couplet-rod"></span>' + NCHAR(13) + NCHAR(10) + N'    <div class="couplet-scroll">' + NCHAR(13) + NCHAR(10) + N'      <span>Đinh</span>' + NCHAR(13) + NCHAR(10) + N'      <span>Mùi</span>' + NCHAR(13) + NCHAR(10) + N'      <span>Khai</span>' + NCHAR(13) + NCHAR(10) + N'      <span>Xuân</span>' + NCHAR(13) + NCHAR(10) + N'      <span>Lộc</span>' + NCHAR(13) + NCHAR(10) + N'    </div>' + NCHAR(13) + NCHAR(10) + N'    <span class="couplet-tassel"></span>' + NCHAR(13) + NCHAR(10) + N'  </aside>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'  <aside class="couplet couplet-right" aria-hidden="true">' + NCHAR(13) + NCHAR(10) + N'    <span class="couplet-rod"></span>' + NCHAR(13) + NCHAR(10) + N'    <div class="couplet-scroll">' + NCHAR(13) + NCHAR(10) + N'      <span>Vạn</span>' + NCHAR(13) + NCHAR(10) + N'      <span>Sự</span>' + NCHAR(13) + NCHAR(10) + N'      <span>Đắc</span>' + NCHAR(13) + NCHAR(10) + N'      <span>Bình</span>' + NCHAR(13) + NCHAR(10) + N'      <span>An</span>' + NCHAR(13) + NCHAR(10) + N'    </div>' + NCHAR(13) + NCHAR(10) + N'    <span class="couplet-tassel"></span>' + NCHAR(13) + NCHAR(10) + N'  </aside>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'  <!-- Sân khấu chính -->' + NCHAR(13) + NCHAR(10) + N'  <div class="stage">' + NCHAR(13) + NCHAR(10) + N'    <main class="tet-card" role="dialog" aria-modal="true" aria-labelledby="tet-title">' + NCHAR(13) + NCHAR(10) + N'      <!-- Hoạ tiết 4 góc -->' + NCHAR(13) + NCHAR(10) + N'      <svg class="corner tl" viewBox="0 0 24 24" fill="none" aria-hidden="true">' + NCHAR(13) + NCHAR(10) + N'        <path d="M1 23V1H23M6 16V6H16" stroke="#f3cf7c" stroke-width="1.5"/>' + NCHAR(13) + NCHAR(10) + N'      </svg>' + NCHAR(13) + NCHAR(10) + N'      <svg class="corner tr" viewBox="0 0 24 24" fill="none" aria-hidden="true">' + NCHAR(13) + NCHAR(10) + N'        <path d="M1 23V1H23M6 16V6H16" stroke="#f3cf7c" stroke-width="1.5"/>' + NCHAR(13) + NCHAR(10) + N'      </svg>' + NCHAR(13) + NCHAR(10) + N'      <svg class="corner bl" viewBox="0 0 24 24" fill="none" aria-hidden="true">' + NCHAR(13) + NCHAR(10) + N'        <path d="M1 23V1H23M6 16V6H16" stroke="#f3cf7c" stroke-width="1.5"/>' + NCHAR(13) + NCHAR(10) + N'      </svg>' + NCHAR(13) + NCHAR(10) + N'      <svg class="corner br" viewBox="0 0 24 24" fill="none" aria-hidden="true">' + NCHAR(13) + NCHAR(10) + N'        <path d="M1 23V1H23M6 16V6H16" stroke="#f3cf7c" stroke-width="1.5"/>' + NCHAR(13) + NCHAR(10) + N'      </svg>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'      <!-- Số năm nền mờ tạo chiều sâu -->' + NCHAR(13) + NCHAR(10) + N'      <div class="year-watermark" aria-hidden="true">2027</div>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'      <button type="button" class="close-btn" id="btn-close" aria-label="Đóng thông báo">&times;</button>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'      <!-- Huy hiệu đỉnh & Thương hiệu -->' + NCHAR(13) + NCHAR(10) + N'      <div class="top-meta">' + NCHAR(13) + NCHAR(10) + N'        <span class="badge">' + NCHAR(13) + NCHAR(10) + N'          <span class="dot" aria-hidden="true"></span>' + NCHAR(13) + NCHAR(10) + N'          Tết Đinh Mùi &middot; Năm Con Dê' + NCHAR(13) + NCHAR(10) + N'        </span>' + NCHAR(13) + NCHAR(10) + N'      </div>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'      <!-- Trung tâm nổi bật: Huy hiệu Linh vật Dê vàng 2027 -->' + NCHAR(13) + NCHAR(10) + N'      <button' + NCHAR(13) + NCHAR(10) + N'        type="button"' + NCHAR(13) + NCHAR(10) + N'        class="zodiac-medallion"' + NCHAR(13) + NCHAR(10) + N'        id="zodiac-medallion"' + NCHAR(13) + NCHAR(10) + N'        title="Chạm để nhận lộc pháo hoa Đinh Mùi"' + NCHAR(13) + NCHAR(10) + N'        aria-label="Huy hiệu linh vật Dê vàng Xuân Đinh Mùi 2027"' + NCHAR(13) + NCHAR(10) + N'      >' + NCHAR(13) + NCHAR(10) + N'        <svg class="goat-emblem" viewBox="0 0 200 200" fill="none" aria-hidden="true">' + NCHAR(13) + NCHAR(10) + N'          <defs>' + NCHAR(13) + NCHAR(10) + N'            <radialGradient id="auraGlow" cx="50%" cy="50%" r="50%">' + NCHAR(13) + NCHAR(10) + N'              <stop offset="0%" stop-color="#f7c85d" stop-opacity="0.42"/>' + NCHAR(13) + NCHAR(10) + N'              <stop offset="68%" stop-color="#d8922d" stop-opacity="0.08"/>' + NCHAR(13) + NCHAR(10) + N'              <stop offset="100%" stop-color="#d8922d" stop-opacity="0"/>' + NCHAR(13) + NCHAR(10) + N'            </radialGradient>' + NCHAR(13) + NCHAR(10) + N'            <radialGradient id="coinBg" cx="50%" cy="38%" r="65%">' + NCHAR(13) + NCHAR(10) + N'              <stop offset="0%" stop-color="#7c1018"/>' + NCHAR(13) + NCHAR(10) + N'              <stop offset="62%" stop-color="#48060b"/>' + NCHAR(13) + NCHAR(10) + N'              <stop offset="100%" stop-color="#220204"/>' + NCHAR(13) + NCHAR(10) + N'            </radialGradient>' + NCHAR(13) + NCHAR(10) + N'            <linearGradient id="goldFoil" x1="15%" y1="10%" x2="88%" y2="92%">' + NCHAR(13) + NCHAR(10) + N'              <stop offset="0%" stop-color="#fff6d1"/>' + NCHAR(13) + NCHAR(10) + N'              <stop offset="32%" stop-color="#f3c862"/>' + NCHAR(13) + NCHAR(10) + N'              <stop offset="56%" stop-color="#fff0ba"/>' + NCHAR(13) + NCHAR(10) + N'              <stop offset="80%" stop-color="#cc8d28"/>' + NCHAR(13) + NCHAR(10) + N'              <stop offset="100%" stop-color="#fae196"/>' + NCHAR(13) + NCHAR(10) + N'            </linearGradient>' + NCHAR(13) + NCHAR(10) + N'            <linearGradient id="hornBack" x1="0%" y1="0%" x2="100%" y2="100%">' + NCHAR(13) + NCHAR(10) + N'              <stop offset="0%" stop-color="#d59a36"/>' + NCHAR(13) + NCHAR(10) + N'              <stop offset="100%" stop-color="#8b5513"/>' + NCHAR(13) + NCHAR(10) + N'            </linearGradient>' + NCHAR(13) + NCHAR(10) + N'            <clipPath id="coinClip">' + NCHAR(13) + NCHAR(10) + N'              <circle cx="100" cy="100" r="66"/>' + NCHAR(13) + NCHAR(10) + N'            </clipPath>' + NCHAR(13) + NCHAR(10) + N'          </defs>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'          <!-- Hào quang mềm -->' + NCHAR(13) + NCHAR(10) + N'          <circle cx="100" cy="100" r="94" fill="url(#auraGlow)"/>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'          <!-- Vòng tinh tú xoay chậm -->' + NCHAR(13) + NCHAR(10) + N'          <circle' + NCHAR(13) + NCHAR(10) + N'            class="ring-outer"' + NCHAR(13) + NCHAR(10) + N'            cx="100"' + NCHAR(13) + NCHAR(10) + N'            cy="100"' + NCHAR(13) + NCHAR(10) + N'            r="84"' + NCHAR(13) + NCHAR(10) + N'            stroke="#f5ce74"' + NCHAR(13) + NCHAR(10) + N'            stroke-opacity="0.55"' + NCHAR(13) + NCHAR(10) + N'            stroke-width="1.6"' + NCHAR(13) + NCHAR(10) + N'            stroke-dasharray="3 8"' + NCHAR(13) + NCHAR(10) + N'          />' + NCHAR(13) + NCHAR(10) + N'          <circle' + NCHAR(13) + NCHAR(10) + N'            class="ring-mid"' + NCHAR(13) + NCHAR(10) + N'            cx="100"' + NCHAR(13) + NCHAR(10) + N'            cy="100"' + NCHAR(13) + NCHAR(10) + N'            r="76"' + NCHAR(13) + NCHAR(10) + N'            stroke="url(#goldFoil)"' + NCHAR(13) + NCHAR(10) + N'            stroke-opacity="0.6"' + NCHAR(13) + NCHAR(10) + N'            stroke-width="1.2"' + NCHAR(13) + NCHAR(10) + N'            stroke-dasharray="22 10 2 10"' + NCHAR(13) + NCHAR(10) + N'          />' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'          <!-- Nền đồng xu sơn mài đỏ -->' + NCHAR(13) + NCHAR(10) + N'          <circle cx="100" cy="100" r="69" stroke="url(#goldFoil)" stroke-width="3" fill="url(#coinBg)"/>' + NCHAR(13) + NCHAR(10) + N'          <circle cx="100" cy="100" r="62" stroke="#f7d680" stroke-opacity="0.3" stroke-width="1"/>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'          <!-- Tia sáng nhẹ phía sau linh vật -->' + NCHAR(13) + NCHAR(10) + N'          <g clip-path="url(#coinClip)" opacity="0.24">' + NCHAR(13) + NCHAR(10) + N'            <path d="M100 100 L72 28 L96 28 Z" fill="#f9d87f"/>' + NCHAR(13) + NCHAR(10) + N'            <path d="M100 100 L118 28 L142 36 Z" fill="#f9d87f"/>' + NCHAR(13) + NCHAR(10) + N'            <path d="M100 100 L152 62 L166 86 Z" fill="#f9d87f"/>' + NCHAR(13) + NCHAR(10) + N'            <path d="M100 100 L38 66 L48 44 Z" fill="#f9d87f"/>' + NCHAR(13) + NCHAR(10) + N'            <path d="M100 100 L30 112 L34 88 Z" fill="#f9d87f"/>' + NCHAR(13) + NCHAR(10) + N'          </g>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'          <!-- Sừng sau (tạo chiều sâu) -->' + NCHAR(13) + NCHAR(10) + N'          <path' + NCHAR(13) + NCHAR(10) + N'            d="M96 63 C88 45 70 36 51 42 C47 43 44 46 46 49 C53 45 64 45 74 51 C80 55 84 60 86 65 Z"' + NCHAR(13) + NCHAR(10) + N'            fill="url(#hornBack)"' + NCHAR(13) + NCHAR(10) + N'          />' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'          <!-- Sừng chính cong uy nghi (vươn nhẹ qua viền tạo hiệu ứng nổi) -->' + NCHAR(13) + NCHAR(10) + N'          <path' + NCHAR(13) + NCHAR(10) + N'            d="M102 64 C98 42 78 29 54 36 C45 39 40 45 43 49 C50 43 61 42 71 47 C81 52 86 59 88 67 Z"' + NCHAR(13) + NCHAR(10) + N'            fill="url(#goldFoil)"' + NCHAR(13) + NCHAR(10) + N'            stroke="#5a0c11"' + NCHAR(13) + NCHAR(10) + N'            stroke-width="0.9"' + NCHAR(13) + NCHAR(10) + N'          />' + NCHAR(13) + NCHAR(10) + N'          <!-- Vằn sừng dê đặc trưng -->' + NCHAR(13) + NCHAR(10) + N'          <path d="M85 41 C82 44 80 48 80 52" stroke="#7c2817" stroke-width="1.6" stroke-linecap="round"/>' + NCHAR(13) + NCHAR(10) + N'          <path d="M76 37 C73 40 72 44 72 47" stroke="#7c2817" stroke-width="1.6" stroke-linecap="round"/>' + NCHAR(13) + NCHAR(10) + N'          <path d="M66 35 C64 38 63 42 64 45" stroke="#7c2817" stroke-width="1.5" stroke-linecap="round"/>' + NCHAR(13) + NCHAR(10) + N'          <path d="M56 36 C55 39 55 42 56 45" stroke="#7c2817" stroke-width="1.4" stroke-linecap="round"/>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'          <!-- Tai thon hướng ra sau -->' + NCHAR(13) + NCHAR(10) + N'          <path' + NCHAR(13) + NCHAR(10) + N'            d="M84 72 C72 68 59 71 51 78 C60 82 72 82 84 78 Z"' + NCHAR(13) + NCHAR(10) + N'            fill="url(#goldFoil)"' + NCHAR(13) + NCHAR(10) + N'            stroke="#5a0c11"' + NCHAR(13) + NCHAR(10) + N'            stroke-width="0.8"' + NCHAR(13) + NCHAR(10) + N'          />' + NCHAR(13) + NCHAR(10) + N'          <path d="M78 75 C71 74 64 75 58 78" stroke="#6f1116" stroke-width="1.4" stroke-linecap="round"/>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'          <!-- Đầu, mõm, chòm râu & cổ Dê vàng cách điệu -->' + NCHAR(13) + NCHAR(10) + N'          <path' + NCHAR(13) + NCHAR(10) + N'            d="M85 67' + NCHAR(13) + NCHAR(10) + N'               C93 62 103 63 111 68' + NCHAR(13) + NCHAR(10) + N'               C119 74 129 83 138 92' + NCHAR(13) + NCHAR(10) + N'               C141 96 141 101 137 104' + NCHAR(13) + NCHAR(10) + N'               C132 108 125 109 121 109' + NCHAR(13) + NCHAR(10) + N'               C124 117 121 127 115 133' + NCHAR(13) + NCHAR(10) + N'               C114 126 112 122 109 119' + NCHAR(13) + NCHAR(10) + N'               C108 125 105 128 102 129' + NCHAR(13) + NCHAR(10) + N'               C102 123 102 118 102 113' + NCHAR(13) + NCHAR(10) + N'               C96 123 93 137 97 155' + NCHAR(13) + NCHAR(10) + N'               C84 157 70 153 60 145' + NCHAR(13) + NCHAR(10) + N'               C58 128 66 109 77 89' + NCHAR(13) + NCHAR(10) + N'               C79 84 81 79 82 76' + NCHAR(13) + NCHAR(10) + N'               Z"' + NCHAR(13) + NCHAR(10) + N'            fill="url(#goldFoil)"' + NCHAR(13) + NCHAR(10) + N'          />' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'          <!-- Mắt, sống mũi, miệng & nét chạm lông cổ -->' + NCHAR(13) + NCHAR(10) + N'          <path d="M101 81 C105 78 111 79 115 83 C110 85 104 85 101 81 Z" fill="#4b060b"/>' + NCHAR(13) + NCHAR(10) + N'          <circle cx="109" cy="81.6" r="1.2" fill="#fff3c6"/>' + NCHAR(13) + NCHAR(10) + N'          <path d="M130 96 C132 95 134 97 133 99" stroke="#4b060b" stroke-width="1.8" stroke-linecap="round"/>' + NCHAR(13) + NCHAR(10) + N'          <path d="M122 106 C127 107 132 105 135 102" stroke="#4b060b" stroke-width="1.3" stroke-linecap="round"/>' + NCHAR(13) + NCHAR(10) + N'          <path d="M84 95 C80 112 80 128 84 145" stroke="#6f1116" stroke-width="1.7" stroke-linecap="round" opacity="0.68"/>' + NCHAR(13) + NCHAR(10) + N'          <path d="M75 107 C71 120 70 133 72 145" stroke="#6f1116" stroke-width="1.3" stroke-linecap="round" opacity="0.5"/>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'          <!-- Mây cát tường ôm chân linh vật -->' + NCHAR(13) + NCHAR(10) + N'          <path' + NCHAR(13) + NCHAR(10) + N'            d="M44 147 C52 138 66 138 74 146 C81 140 94 141 100 148 C108 141 121 140 128 146 C136 138 148 139 156 147"' + NCHAR(13) + NCHAR(10) + N'            stroke="url(#goldFoil)"' + NCHAR(13) + NCHAR(10) + N'            stroke-width="2.6"' + NCHAR(13) + NCHAR(10) + N'            stroke-linecap="round"' + NCHAR(13) + NCHAR(10) + N'            fill="none"' + NCHAR(13) + NCHAR(10) + N'          />' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'          <!-- Sao 4 cánh lấp lánh -->' + NCHAR(13) + NCHAR(10) + N'          <path d="M138 56 L140 62 L146 64 L140 66 L138 72 L136 66 L130 64 L136 62 Z" fill="#fff2be"/>' + NCHAR(13) + NCHAR(10) + N'          <path d="M46 105 L47.5 109.5 L52 111 L47.5 112.5 L46 117 L44.5 112.5 L40 111 L44.5 109.5 Z" fill="#fae095"/>' + NCHAR(13) + NCHAR(10) + N'        </svg>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'        <!-- Ấn triện đỏ Năm Mùi -->' + NCHAR(13) + NCHAR(10) + N'        <span class="zodiac-seal">' + NCHAR(13) + NCHAR(10) + N'          <strong>MÙI</strong>' + NCHAR(13) + NCHAR(10) + N'          <small>2027</small>' + NCHAR(13) + NCHAR(10) + N'        </span>' + NCHAR(13) + NCHAR(10) + N'      </button>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'      <!-- Cụm tiêu đề Năm Mùi nổi bật -->' + NCHAR(13) + NCHAR(10) + N'      <p class="brand">StyleStore &middot; Chúc Mừng Năm Mới</p>' + NCHAR(13) + NCHAR(10) + N'      <h1 class="title" id="tet-title">Xuân Đinh Mùi</h1>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'      <div class="year-ribbon" aria-label="Năm 2027">' + NCHAR(13) + NCHAR(10) + N'        <span class="ribbon-line" aria-hidden="true"></span>' + NCHAR(13) + NCHAR(10) + N'        <span class="year-number">2027</span>' + NCHAR(13) + NCHAR(10) + N'        <span class="ribbon-line" aria-hidden="true"></span>' + NCHAR(13) + NCHAR(10) + N'      </div>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'      <p class="subtitle">Cát Tường Thịnh Vượng &middot; Bứt Phá Mọi Dự Định</p>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'      <p class="wish">' + NCHAR(13) + NCHAR(10) + N'        Bước sang năm mới <strong>Đinh Mùi</strong>, kính chúc quý khách cùng gia đình' + NCHAR(13) + NCHAR(10) + N'        dồi dào sức khỏe, tài lộc sung túc, vạn sự bình an và luôn tỏa sáng phong cách riêng.' + NCHAR(13) + NCHAR(10) + N'      </p>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'      <!-- Khu vực Lì xì / Gieo quẻ Năm Mùi -->' + NCHAR(13) + NCHAR(10) + N'      <section class="lixi-box" aria-label="Lì xì đầu xuân Đinh Mùi">' + NCHAR(13) + NCHAR(10) + N'        <button type="button" class="lixi-trigger" id="btn-lixi">' + NCHAR(13) + NCHAR(10) + N'          <span aria-hidden="true">&#129511;</span>' + NCHAR(13) + NCHAR(10) + N'          <span id="lixi-label">Mở lì xì &amp; hái lộc Đinh Mùi</span>' + NCHAR(13) + NCHAR(10) + N'        </button>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'        <div class="lixi-result" id="lixi-result">' + NCHAR(13) + NCHAR(10) + N'          <p class="lixi-blessing" id="wish-text">' + NCHAR(13) + NCHAR(10) + N'            Quẻ Xuân Đinh Mùi: Khai xuân thuận lợi — Tài lộc dồi dào cả năm!' + NCHAR(13) + NCHAR(10) + N'          </p>' + NCHAR(13) + NCHAR(10) + N'          <div class="voucher-row">' + NCHAR(13) + NCHAR(10) + N'            <span class="voucher-pill" id="voucher-code">DINHMUI2027</span>' + NCHAR(13) + NCHAR(10) + N'            <button type="button" class="copy-btn" id="btn-copy">Sao chép mã</button>' + NCHAR(13) + NCHAR(10) + N'          </div>' + NCHAR(13) + NCHAR(10) + N'        </div>' + NCHAR(13) + NCHAR(10) + N'      </section>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'      <!-- Nút hành động -->' + NCHAR(13) + NCHAR(10) + N'      <div class="actions">' + NCHAR(13) + NCHAR(10) + N'        <a href="/products" class="cta-btn" id="btn-cta">' + NCHAR(13) + NCHAR(10) + N'          Khám phá BST Đinh Mùi 2027' + NCHAR(13) + NCHAR(10) + N'          <span aria-hidden="true">&rarr;</span>' + NCHAR(13) + NCHAR(10) + N'        </a>' + NCHAR(13) + NCHAR(10) + N'        <div class="secondary-links">' + NCHAR(13) + NCHAR(10) + N'          <button type="button" class="link-btn" id="btn-dont-show">Không hiện lại hôm nay</button>' + NCHAR(13) + NCHAR(10) + N'          <button type="button" class="link-btn" id="btn-dismiss">Để sau</button>' + NCHAR(13) + NCHAR(10) + N'        </div>' + NCHAR(13) + NCHAR(10) + N'      </div>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'      <p class="hint-note">Chạm linh vật Dê vàng hoặc nền đỏ để bắn pháo hoa</p>' + NCHAR(13) + NCHAR(10) + N'    </main>' + NCHAR(13) + NCHAR(10) + N'  </div>' + NCHAR(13) + NCHAR(10) + NCHAR(13) + NCHAR(10) + N'  <div class="toast" id="toast" role="status" aria-live="polite"></div>', CAST(N'' AS NVARCHAR(MAX)) + N':root {' + NCHAR(10) + N'  --bg-top: #8f111a;' + NCHAR(10) + N'  --bg-mid: #53070c;' + NCHAR(10) + N'  --bg-deep: #220204;' + NCHAR(10) + N'  --card-a: #7e0f18;' + NCHAR(10) + N'  --card-b: #44050a;' + NCHAR(10) + N'  --gold-bright: #fff0b8;' + NCHAR(10) + N'  --gold: #eab955;' + NCHAR(10) + N'  --gold-deep: #b27820;' + NCHAR(10) + N'  --seal-red: #b51822;' + NCHAR(10) + N'  --ivory: #fdf4e2;' + NCHAR(10) + N'  --muted: #ebd0a0;' + NCHAR(10) + N'  --line-gold: rgba(246, 209, 125, 0.45);' + NCHAR(10) + N'  --shadow-card: 0 30px 90px rgba(8, 0, 2, 0.72), 0 0 0 1px rgba(248, 214, 134, 0.28);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'*, *::before, *::after {' + NCHAR(10) + N'  box-sizing: border-box;' + NCHAR(10) + N'  margin: 0;' + NCHAR(10) + N'  padding: 0;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'html, body {' + NCHAR(10) + N'  width: 100%;' + NCHAR(10) + N'  min-height: 100%;' + NCHAR(10) + N'  overflow-x: hidden;' + NCHAR(10) + N'  background: radial-gradient(circle at 50% 20%, var(--bg-top) 0%, var(--bg-mid) 52%, var(--bg-deep) 100%);' + NCHAR(10) + N'  color: var(--ivory);' + NCHAR(10) + N'  font-family: "Segoe UI", system-ui, -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif;' + NCHAR(10) + N'  -webkit-font-smoothing: antialiased;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Nền hào quang, tia nắng & họa tiết trống/chấm vàng */' + NCHAR(10) + N'.bg-glow {' + NCHAR(10) + N'  position: fixed;' + NCHAR(10) + N'  inset: 0;' + NCHAR(10) + N'  pointer-events: none;' + NCHAR(10) + N'  z-index: 0;' + NCHAR(10) + N'  background:' + NCHAR(10) + N'    radial-gradient(ellipse 65% 42% at 50% 10%, rgba(250, 208, 110, 0.22), transparent 68%),' + NCHAR(10) + N'    radial-gradient(circle at 12% 85%, rgba(217, 130, 42, 0.14), transparent 46%),' + NCHAR(10) + N'    radial-gradient(circle at 88% 82%, rgba(235, 168, 70, 0.12), transparent 46%);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.bg-sunburst {' + NCHAR(10) + N'  position: fixed;' + NCHAR(10) + N'  inset: -40%;' + NCHAR(10) + N'  pointer-events: none;' + NCHAR(10) + N'  z-index: 0;' + NCHAR(10) + N'  opacity: 0.08;' + NCHAR(10) + N'  background: repeating-conic-gradient(' + NCHAR(10) + N'    from 0deg at 50% 50%,' + NCHAR(10) + N'    #f9d678 0deg 8deg,' + NCHAR(10) + N'    transparent 8deg 24deg' + NCHAR(10) + N'  );' + NCHAR(10) + N'  animation: slowSpin 90s linear infinite;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.bg-pattern {' + NCHAR(10) + N'  position: fixed;' + NCHAR(10) + N'  inset: 0;' + NCHAR(10) + N'  pointer-events: none;' + NCHAR(10) + N'  z-index: 0;' + NCHAR(10) + N'  opacity: 0.08;' + NCHAR(10) + N'  background-image:' + NCHAR(10) + N'    radial-gradient(circle at 20px 20px, #f7d98b 1px, transparent 1.2px),' + NCHAR(10) + N'    radial-gradient(circle at 60px 60px, #f7d98b 1px, transparent 1.2px);' + NCHAR(10) + N'  background-size: 80px 80px;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'#fx-canvas {' + NCHAR(10) + N'  position: fixed;' + NCHAR(10) + N'  inset: 0;' + NCHAR(10) + N'  width: 100%;' + NCHAR(10) + N'  height: 100%;' + NCHAR(10) + N'  pointer-events: none;' + NCHAR(10) + N'  z-index: 2;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Cánh hoa mai & hoa đào rơi bằng CSS thuần */' + NCHAR(10) + N'.css-petals {' + NCHAR(10) + N'  position: fixed;' + NCHAR(10) + N'  inset: 0;' + NCHAR(10) + N'  overflow: hidden;' + NCHAR(10) + N'  pointer-events: none;' + NCHAR(10) + N'  z-index: 1;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.petal {' + NCHAR(10) + N'  position: absolute;' + NCHAR(10) + N'  top: -8%;' + NCHAR(10) + N'  left: var(--x, 50%);' + NCHAR(10) + N'  width: var(--s, 11px);' + NCHAR(10) + N'  height: calc(var(--s, 11px) * 0.72);' + NCHAR(10) + N'  border-radius: 75% 0 75% 0;' + NCHAR(10) + N'  background: linear-gradient(135deg, #fff1b5 0%, #f4c64f 55%, #d6962a 100%);' + NCHAR(10) + N'  box-shadow: 0 0 9px rgba(248, 211, 110, 0.5);' + NCHAR(10) + N'  opacity: 0;' + NCHAR(10) + N'  animation: petalFall var(--d, 11s) linear var(--delay, 0s) infinite;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.petal.peach {' + NCHAR(10) + N'  background: linear-gradient(135deg, #ffe0e8 0%, #f79ab2 60%, #d86585 100%);' + NCHAR(10) + N'  box-shadow: 0 0 9px rgba(247, 154, 178, 0.42);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.petal:nth-child(1)  { --x: 5%;  --s: 12px; --d: 11s;   --delay: -1s;   --drift: 30px; }' + NCHAR(10) + N'.petal:nth-child(2)  { --x: 13%; --s: 9px;  --d: 13s;   --delay: -4s;   --drift: -24px; }' + NCHAR(10) + N'.petal:nth-child(3)  { --x: 21%; --s: 12px; --d: 10s;   --delay: -7s;   --drift: 24px; }' + NCHAR(10) + N'.petal:nth-child(4)  { --x: 31%; --s: 9px;  --d: 14s;   --delay: -2s;   --drift: 34px; }' + NCHAR(10) + N'.petal:nth-child(5)  { --x: 41%; --s: 10px; --d: 12s;   --delay: -9s;   --drift: -22px; }' + NCHAR(10) + N'.petal:nth-child(6)  { --x: 52%; --s: 13px; --d: 11.5s; --delay: -3s;   --drift: 28px; }' + NCHAR(10) + N'.petal:nth-child(7)  { --x: 61%; --s: 9px;  --d: 13.5s; --delay: -6s;   --drift: -32px; }' + NCHAR(10) + N'.petal:nth-child(8)  { --x: 70%; --s: 12px; --d: 10.5s; --delay: -8s;   --drift: 24px; }' + NCHAR(10) + N'.petal:nth-child(9)  { --x: 79%; --s: 9px;  --d: 12.5s; --delay: -5s;   --drift: -26px; }' + NCHAR(10) + N'.petal:nth-child(10) { --x: 88%; --s: 12px; --d: 11s;   --delay: -1.5s; --drift: -18px; }' + NCHAR(10) + N'.petal:nth-child(11) { --x: 94%; --s: 9px;  --d: 14.5s; --delay: -10s;  --drift: -28px; }' + NCHAR(10) + N'.petal:nth-child(12) { --x: 47%; --s: 8px;  --d: 15s;   --delay: -12s;  --drift: 22px; }' + NCHAR(10) + NCHAR(10) + N'@keyframes petalFall {' + NCHAR(10) + N'  0% { transform: translate3d(0, 0, 0) rotate(0deg); opacity: 0; }' + NCHAR(10) + N'  12% { opacity: 0.88; }' + NCHAR(10) + N'  50% { transform: translate3d(var(--drift, 28px), 52vh, 0) rotate(170deg); }' + NCHAR(10) + N'  88% { opacity: 0.78; }' + NCHAR(10) + N'  100% { transform: translate3d(calc(var(--drift, 28px) * -0.6), 112vh, 0) rotate(340deg); opacity: 0; }' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'@keyframes slowSpin {' + NCHAR(10) + N'  to { transform: rotate(360deg); }' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'@keyframes slowSpinReverse {' + NCHAR(10) + N'  to { transform: rotate(-360deg); }' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Đèn lồng 2 góc */' + NCHAR(10) + N'.lantern {' + NCHAR(10) + N'  position: fixed;' + NCHAR(10) + N'  top: -6px;' + NCHAR(10) + N'  width: clamp(46px, 6vw, 76px);' + NCHAR(10) + N'  z-index: 3;' + NCHAR(10) + N'  pointer-events: none;' + NCHAR(10) + N'  transform-origin: top center;' + NCHAR(10) + N'  filter: drop-shadow(0 12px 24px rgba(0, 0, 0, 0.48));' + NCHAR(10) + N'  animation: sway 4.8s ease-in-out infinite;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.lantern-left { left: clamp(8px, 3vw, 44px); }' + NCHAR(10) + N'.lantern-right { right: clamp(8px, 3vw, 44px); animation-delay: -2.2s; }' + NCHAR(10) + NCHAR(10) + N'@keyframes sway {' + NCHAR(10) + N'  0%, 100% { transform: rotate(-4deg); }' + NCHAR(10) + N'  50% { transform: rotate(4deg); }' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Cặp câu đối đỏ vàng hai bên (màn hình rộng) */' + NCHAR(10) + N'.couplet {' + NCHAR(10) + N'  position: fixed;' + NCHAR(10) + N'  top: 50%;' + NCHAR(10) + N'  transform: translateY(-48%);' + NCHAR(10) + N'  z-index: 3;' + NCHAR(10) + N'  display: flex;' + NCHAR(10) + N'  flex-direction: column;' + NCHAR(10) + N'  align-items: center;' + NCHAR(10) + N'  pointer-events: none;' + NCHAR(10) + N'  filter: drop-shadow(0 18px 28px rgba(0, 0, 0, 0.5));' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.couplet-left { left: clamp(18px, 5vw, 90px); }' + NCHAR(10) + N'.couplet-right { right: clamp(18px, 5vw, 90px); }' + NCHAR(10) + NCHAR(10) + N'.couplet-rod {' + NCHAR(10) + N'  width: 68px;' + NCHAR(10) + N'  height: 7px;' + NCHAR(10) + N'  border-radius: 999px;' + NCHAR(10) + N'  background: linear-gradient(90deg, #9c671c, #fae29b, #9c671c);' + NCHAR(10) + N'  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.couplet-scroll {' + NCHAR(10) + N'  width: 54px;' + NCHAR(10) + N'  padding: 18px 0;' + NCHAR(10) + N'  border-left: 2px solid #eab955;' + NCHAR(10) + N'  border-right: 2px solid #eab955;' + NCHAR(10) + N'  border-bottom: 3px solid #eab955;' + NCHAR(10) + N'  background: linear-gradient(180deg, #a8141d 0%, #6f0910 100%);' + NCHAR(10) + N'  display: flex;' + NCHAR(10) + N'  flex-direction: column;' + NCHAR(10) + N'  align-items: center;' + NCHAR(10) + N'  gap: 14px;' + NCHAR(10) + N'  font-family: Georgia, "Times New Roman", serif;' + NCHAR(10) + N'  font-size: 13px;' + NCHAR(10) + N'  font-weight: 700;' + NCHAR(10) + N'  letter-spacing: 0.08em;' + NCHAR(10) + N'  text-transform: uppercase;' + NCHAR(10) + N'  color: #fce29a;' + NCHAR(10) + N'  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.55);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.couplet-tassel {' + NCHAR(10) + N'  width: 4px;' + NCHAR(10) + N'  height: 36px;' + NCHAR(10) + N'  background: linear-gradient(180deg, #f3c862 0%, #c92c27 45%, #8a0e14 100%);' + NCHAR(10) + N'  border-radius: 0 0 4px 4px;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Sân khấu & Thiệp chính */' + NCHAR(10) + N'.stage {' + NCHAR(10) + N'  position: relative;' + NCHAR(10) + N'  z-index: 4;' + NCHAR(10) + N'  display: flex;' + NCHAR(10) + N'  min-height: 100vh;' + NCHAR(10) + N'  min-height: 100dvh;' + NCHAR(10) + N'  padding: clamp(14px, 3vw, 28px);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.tet-card {' + NCHAR(10) + N'  position: relative;' + NCHAR(10) + N'  margin: auto;' + NCHAR(10) + N'  width: min(100%, 560px);' + NCHAR(10) + N'  border-radius: 24px;' + NCHAR(10) + N'  padding: clamp(22px, 3.8vw, 34px) clamp(18px, 4vw, 36px) clamp(18px, 3.2vw, 26px);' + NCHAR(10) + N'  text-align: center;' + NCHAR(10) + N'  background:' + NCHAR(10) + N'    radial-gradient(circle at 50% 18%, rgba(250, 206, 108, 0.2) 0%, transparent 55%),' + NCHAR(10) + N'    linear-gradient(168deg, var(--card-a) 0%, var(--card-b) 100%);' + NCHAR(10) + N'  border: 1px solid var(--line-gold);' + NCHAR(10) + N'  box-shadow: var(--shadow-card);' + NCHAR(10) + N'  overflow: hidden;' + NCHAR(10) + N'  animation: cardEnter 0.65s cubic-bezier(0.22, 1, 0.36, 1) both;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.tet-card::before {' + NCHAR(10) + N'  content: "";' + NCHAR(10) + N'  position: absolute;' + NCHAR(10) + N'  inset: 9px;' + NCHAR(10) + N'  border-radius: 16px;' + NCHAR(10) + N'  border: 1px solid rgba(248, 215, 134, 0.28);' + NCHAR(10) + N'  pointer-events: none;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'@keyframes cardEnter {' + NCHAR(10) + N'  from { opacity: 0; transform: translateY(16px) scale(0.97); }' + NCHAR(10) + N'  to { opacity: 1; transform: translateY(0) scale(1); }' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.year-watermark {' + NCHAR(10) + N'  position: absolute;' + NCHAR(10) + N'  top: 52px;' + NCHAR(10) + N'  left: 50%;' + NCHAR(10) + N'  transform: translateX(-50%);' + NCHAR(10) + N'  font-family: Georgia, "Times New Roman", serif;' + NCHAR(10) + N'  font-size: clamp(92px, 22vw, 152px);' + NCHAR(10) + N'  font-weight: 700;' + NCHAR(10) + N'  letter-spacing: 0.06em;' + NCHAR(10) + N'  line-height: 1;' + NCHAR(10) + N'  color: rgba(250, 216, 126, 0.06);' + NCHAR(10) + N'  pointer-events: none;' + NCHAR(10) + N'  user-select: none;' + NCHAR(10) + N'  z-index: 0;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Hoạ tiết góc */' + NCHAR(10) + N'.corner {' + NCHAR(10) + N'  position: absolute;' + NCHAR(10) + N'  width: 24px;' + NCHAR(10) + N'  height: 24px;' + NCHAR(10) + N'  pointer-events: none;' + NCHAR(10) + N'  opacity: 0.78;' + NCHAR(10) + N'}' + NCHAR(10) + N'.corner.tl { top: 13px; left: 13px; }' + NCHAR(10) + N'.corner.tr { top: 13px; right: 13px; transform: scaleX(-1); }' + NCHAR(10) + N'.corner.bl { bottom: 13px; left: 13px; transform: scaleY(-1); }' + NCHAR(10) + N'.corner.br { bottom: 13px; right: 13px; transform: scale(-1); }' + NCHAR(10) + NCHAR(10) + N'/* Nút đóng */' + NCHAR(10) + N'.close-btn {' + NCHAR(10) + N'  position: absolute;' + NCHAR(10) + N'  top: 16px;' + NCHAR(10) + N'  right: 16px;' + NCHAR(10) + N'  width: 34px;' + NCHAR(10) + N'  height: 34px;' + NCHAR(10) + N'  border-radius: 999px;' + NCHAR(10) + N'  border: 1px solid rgba(245, 215, 142, 0.38);' + NCHAR(10) + N'  background: rgba(36, 4, 7, 0.54);' + NCHAR(10) + N'  color: var(--gold-bright);' + NCHAR(10) + N'  font-size: 19px;' + NCHAR(10) + N'  line-height: 1;' + NCHAR(10) + N'  display: grid;' + NCHAR(10) + N'  place-items: center;' + NCHAR(10) + N'  cursor: pointer;' + NCHAR(10) + N'  z-index: 6;' + NCHAR(10) + N'  transition: background 0.2s ease, transform 0.2s ease;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.close-btn:hover {' + NCHAR(10) + N'  background: rgba(245, 215, 142, 0.22);' + NCHAR(10) + N'  transform: scale(1.06);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'button:focus-visible,' + NCHAR(10) + N'a:focus-visible {' + NCHAR(10) + N'  outline: 2px solid var(--gold-bright);' + NCHAR(10) + N'  outline-offset: 2px;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Huy hiệu đỉnh */' + NCHAR(10) + N'.top-meta {' + NCHAR(10) + N'  position: relative;' + NCHAR(10) + N'  z-index: 2;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.badge {' + NCHAR(10) + N'  display: inline-flex;' + NCHAR(10) + N'  align-items: center;' + NCHAR(10) + N'  gap: 8px;' + NCHAR(10) + N'  padding: 5px 15px;' + NCHAR(10) + N'  border-radius: 999px;' + NCHAR(10) + N'  border: 1px solid rgba(248, 215, 134, 0.5);' + NCHAR(10) + N'  background: rgba(42, 4, 7, 0.52);' + NCHAR(10) + N'  color: var(--gold-bright);' + NCHAR(10) + N'  font-size: 11px;' + NCHAR(10) + N'  font-weight: 700;' + NCHAR(10) + N'  letter-spacing: 0.14em;' + NCHAR(10) + N'  text-transform: uppercase;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.badge .dot {' + NCHAR(10) + N'  width: 6px;' + NCHAR(10) + N'  height: 6px;' + NCHAR(10) + N'  border-radius: 999px;' + NCHAR(10) + N'  background: var(--gold);' + NCHAR(10) + N'  box-shadow: 0 0 8px var(--gold-bright);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Trung tâm Linh vật Dê vàng Đinh Mùi */' + NCHAR(10) + N'.zodiac-medallion {' + NCHAR(10) + N'  position: relative;' + NCHAR(10) + N'  z-index: 2;' + NCHAR(10) + N'  display: block;' + NCHAR(10) + N'  margin: 10px auto 6px;' + NCHAR(10) + N'  width: clamp(148px, 34vw, 186px);' + NCHAR(10) + N'  height: clamp(148px, 34vw, 186px);' + NCHAR(10) + N'  padding: 0;' + NCHAR(10) + N'  border: none;' + NCHAR(10) + N'  background: transparent;' + NCHAR(10) + N'  cursor: pointer;' + NCHAR(10) + N'  filter: drop-shadow(0 14px 28px rgba(0, 0, 0, 0.45));' + NCHAR(10) + N'  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);' + NCHAR(10) + N'  animation: gentleFloat 4.2s ease-in-out infinite;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.zodiac-medallion:hover {' + NCHAR(10) + N'  transform: scale(1.045);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.zodiac-medallion:active {' + NCHAR(10) + N'  transform: scale(0.97);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'@keyframes gentleFloat {' + NCHAR(10) + N'  0%, 100% { transform: translateY(0); }' + NCHAR(10) + N'  50% { transform: translateY(-4px); }' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.goat-emblem {' + NCHAR(10) + N'  width: 100%;' + NCHAR(10) + N'  height: 100%;' + NCHAR(10) + N'  display: block;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.ring-outer {' + NCHAR(10) + N'  transform-origin: 100px 100px;' + NCHAR(10) + N'  animation: slowSpin 38s linear infinite;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.ring-mid {' + NCHAR(10) + N'  transform-origin: 100px 100px;' + NCHAR(10) + N'  animation: slowSpinReverse 52s linear infinite;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Ấn triện đỏ MÙI 2027 */' + NCHAR(10) + N'.zodiac-seal {' + NCHAR(10) + N'  position: absolute;' + NCHAR(10) + N'  right: 2px;' + NCHAR(10) + N'  bottom: 12px;' + NCHAR(10) + N'  width: 44px;' + NCHAR(10) + N'  height: 44px;' + NCHAR(10) + N'  border-radius: 8px;' + NCHAR(10) + N'  background: linear-gradient(145deg, #c91d27 0%, #8f0f17 100%);' + NCHAR(10) + N'  border: 2px solid #fae19a;' + NCHAR(10) + N'  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.5);' + NCHAR(10) + N'  display: flex;' + NCHAR(10) + N'  flex-direction: column;' + NCHAR(10) + N'  align-items: center;' + NCHAR(10) + N'  justify-content: center;' + NCHAR(10) + N'  line-height: 1.05;' + NCHAR(10) + N'  transform: rotate(8deg);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.zodiac-seal strong {' + NCHAR(10) + N'  color: #fff4c8;' + NCHAR(10) + N'  font-size: 12px;' + NCHAR(10) + N'  font-weight: 800;' + NCHAR(10) + N'  letter-spacing: 0.06em;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.zodiac-seal small {' + NCHAR(10) + N'  color: #f6d178;' + NCHAR(10) + N'  font-size: 8.5px;' + NCHAR(10) + N'  font-weight: 700;' + NCHAR(10) + N'  letter-spacing: 0.04em;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Typography nổi bật Năm Mùi */' + NCHAR(10) + N'.brand {' + NCHAR(10) + N'  position: relative;' + NCHAR(10) + N'  z-index: 2;' + NCHAR(10) + N'  margin-top: 2px;' + NCHAR(10) + N'  font-size: 11.5px;' + NCHAR(10) + N'  font-weight: 600;' + NCHAR(10) + N'  letter-spacing: 0.24em;' + NCHAR(10) + N'  text-transform: uppercase;' + NCHAR(10) + N'  color: var(--muted);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.title {' + NCHAR(10) + N'  position: relative;' + NCHAR(10) + N'  z-index: 2;' + NCHAR(10) + N'  margin-top: 4px;' + NCHAR(10) + N'  font-family: Georgia, "Times New Roman", serif;' + NCHAR(10) + N'  font-size: clamp(32px, 7.2vw, 50px);' + NCHAR(10) + N'  font-weight: 700;' + NCHAR(10) + N'  line-height: 1.08;' + NCHAR(10) + N'  letter-spacing: 0.02em;' + NCHAR(10) + N'  text-transform: uppercase;' + NCHAR(10) + N'  background: linear-gradient(118deg, #fff6d6 8%, #f0c259 34%, #fff9e3 50%, #cc8f2b 78%, #fbe49e 100%);' + NCHAR(10) + N'  background-size: 220% auto;' + NCHAR(10) + N'  -webkit-background-clip: text;' + NCHAR(10) + N'  background-clip: text;' + NCHAR(10) + N'  color: transparent;' + NCHAR(10) + N'  filter: drop-shadow(0 4px 14px rgba(242, 194, 82, 0.28));' + NCHAR(10) + N'  animation: goldShimmer 5s linear infinite;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'@keyframes goldShimmer {' + NCHAR(10) + N'  to { background-position: 220% center; }' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.year-ribbon {' + NCHAR(10) + N'  position: relative;' + NCHAR(10) + N'  z-index: 2;' + NCHAR(10) + N'  display: flex;' + NCHAR(10) + N'  align-items: center;' + NCHAR(10) + N'  justify-content: center;' + NCHAR(10) + N'  gap: 12px;' + NCHAR(10) + N'  margin: 8px auto 6px;' + NCHAR(10) + N'  width: min(82%, 300px);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.ribbon-line {' + NCHAR(10) + N'  flex: 1;' + NCHAR(10) + N'  height: 1px;' + NCHAR(10) + N'  background: linear-gradient(90deg, transparent, var(--gold), transparent);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.year-number {' + NCHAR(10) + N'  padding: 2px 14px;' + NCHAR(10) + N'  border-radius: 6px;' + NCHAR(10) + N'  border: 1px solid rgba(248, 215, 134, 0.55);' + NCHAR(10) + N'  background: rgba(34, 3, 6, 0.5);' + NCHAR(10) + N'  color: var(--gold-bright);' + NCHAR(10) + N'  font-family: Georgia, "Times New Roman", serif;' + NCHAR(10) + N'  font-size: clamp(18px, 4vw, 22px);' + NCHAR(10) + N'  font-weight: 700;' + NCHAR(10) + N'  letter-spacing: 0.18em;' + NCHAR(10) + N'  text-indent: 0.18em;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.subtitle {' + NCHAR(10) + N'  position: relative;' + NCHAR(10) + N'  z-index: 2;' + NCHAR(10) + N'  margin-top: 4px;' + NCHAR(10) + N'  font-size: clamp(12.5px, 2.7vw, 14.5px);' + NCHAR(10) + N'  font-weight: 600;' + NCHAR(10) + N'  letter-spacing: 0.08em;' + NCHAR(10) + N'  color: var(--gold-bright);' + NCHAR(10) + N'  text-transform: uppercase;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.wish {' + NCHAR(10) + N'  position: relative;' + NCHAR(10) + N'  z-index: 2;' + NCHAR(10) + N'  max-width: 455px;' + NCHAR(10) + N'  margin: 10px auto 0;' + NCHAR(10) + N'  font-size: clamp(13.5px, 2.8vw, 14.8px);' + NCHAR(10) + N'  line-height: 1.6;' + NCHAR(10) + N'  color: var(--ivory);' + NCHAR(10) + N'  opacity: 0.94;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.wish strong {' + NCHAR(10) + N'  color: var(--gold-bright);' + NCHAR(10) + N'  font-weight: 700;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Hộp Lì xì & Ưu đãi */' + NCHAR(10) + N'.lixi-box {' + NCHAR(10) + N'  position: relative;' + NCHAR(10) + N'  z-index: 2;' + NCHAR(10) + N'  margin-top: 16px;' + NCHAR(10) + N'  padding: 12px 14px;' + NCHAR(10) + N'  border-radius: 16px;' + NCHAR(10) + N'  background: rgba(30, 2, 5, 0.46);' + NCHAR(10) + N'  border: 1px dashed rgba(246, 211, 130, 0.48);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.lixi-trigger {' + NCHAR(10) + N'  display: inline-flex;' + NCHAR(10) + N'  align-items: center;' + NCHAR(10) + N'  justify-content: center;' + NCHAR(10) + N'  gap: 8px;' + NCHAR(10) + N'  width: 100%;' + NCHAR(10) + N'  padding: 10px 14px;' + NCHAR(10) + N'  border-radius: 11px;' + NCHAR(10) + N'  border: 1px solid rgba(250, 219, 136, 0.5);' + NCHAR(10) + N'  background: linear-gradient(135deg, #ab1721 0%, #7d0c14 100%);' + NCHAR(10) + N'  color: var(--gold-bright);' + NCHAR(10) + N'  font-size: 13.8px;' + NCHAR(10) + N'  font-weight: 600;' + NCHAR(10) + N'  cursor: pointer;' + NCHAR(10) + N'  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.lixi-trigger:hover {' + NCHAR(10) + N'  transform: translateY(-1px);' + NCHAR(10) + N'  border-color: var(--gold-bright);' + NCHAR(10) + N'  box-shadow: 0 8px 22px rgba(218, 165, 62, 0.25);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.lixi-result {' + NCHAR(10) + N'  margin-top: 10px;' + NCHAR(10) + N'  padding-top: 10px;' + NCHAR(10) + N'  border-top: 1px solid rgba(245, 215, 142, 0.2);' + NCHAR(10) + N'  display: flex;' + NCHAR(10) + N'  flex-direction: column;' + NCHAR(10) + N'  align-items: center;' + NCHAR(10) + N'  gap: 8px;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.lixi-result.hidden {' + NCHAR(10) + N'  display: none;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.lixi-blessing {' + NCHAR(10) + N'  font-size: 13px;' + NCHAR(10) + N'  color: var(--muted);' + NCHAR(10) + N'  font-style: italic;' + NCHAR(10) + N'  line-height: 1.45;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.voucher-row {' + NCHAR(10) + N'  display: flex;' + NCHAR(10) + N'  flex-wrap: wrap;' + NCHAR(10) + N'  align-items: center;' + NCHAR(10) + N'  justify-content: center;' + NCHAR(10) + N'  gap: 8px;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.voucher-pill {' + NCHAR(10) + N'  padding: 5px 13px;' + NCHAR(10) + N'  border-radius: 8px;' + NCHAR(10) + N'  background: rgba(245, 215, 142, 0.14);' + NCHAR(10) + N'  border: 1px solid rgba(245, 215, 142, 0.48);' + NCHAR(10) + N'  color: var(--gold-bright);' + NCHAR(10) + N'  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;' + NCHAR(10) + N'  font-size: 13.5px;' + NCHAR(10) + N'  font-weight: 700;' + NCHAR(10) + N'  letter-spacing: 0.08em;' + NCHAR(10) + N'  user-select: all;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.copy-btn {' + NCHAR(10) + N'  padding: 6px 12px;' + NCHAR(10) + N'  border-radius: 8px;' + NCHAR(10) + N'  border: 1px solid rgba(245, 215, 142, 0.42);' + NCHAR(10) + N'  background: rgba(255, 244, 214, 0.09);' + NCHAR(10) + N'  color: var(--ivory);' + NCHAR(10) + N'  font-size: 12.5px;' + NCHAR(10) + N'  font-weight: 600;' + NCHAR(10) + N'  cursor: pointer;' + NCHAR(10) + N'  transition: background 0.2s ease;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.copy-btn:hover {' + NCHAR(10) + N'  background: rgba(245, 215, 142, 0.22);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Nút hành động chính */' + NCHAR(10) + N'.actions {' + NCHAR(10) + N'  position: relative;' + NCHAR(10) + N'  z-index: 2;' + NCHAR(10) + N'  margin-top: 16px;' + NCHAR(10) + N'  display: flex;' + NCHAR(10) + N'  flex-direction: column;' + NCHAR(10) + N'  align-items: center;' + NCHAR(10) + N'  gap: 9px;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.cta-btn {' + NCHAR(10) + N'  display: inline-flex;' + NCHAR(10) + N'  align-items: center;' + NCHAR(10) + N'  justify-content: center;' + NCHAR(10) + N'  gap: 8px;' + NCHAR(10) + N'  width: 100%;' + NCHAR(10) + N'  padding: 12.5px 20px;' + NCHAR(10) + N'  border-radius: 12px;' + NCHAR(10) + N'  border: none;' + NCHAR(10) + N'  background: linear-gradient(135deg, #fae29b 0%, #e0a841 55%, #bf8323 100%);' + NCHAR(10) + N'  color: #360407;' + NCHAR(10) + N'  font-size: 14.8px;' + NCHAR(10) + N'  font-weight: 700;' + NCHAR(10) + N'  text-decoration: none;' + NCHAR(10) + N'  cursor: pointer;' + NCHAR(10) + N'  box-shadow: 0 10px 26px rgba(14, 0, 2, 0.4);' + NCHAR(10) + N'  transition: transform 0.2s ease, filter 0.2s ease;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.cta-btn:hover {' + NCHAR(10) + N'  transform: translateY(-1px);' + NCHAR(10) + N'  filter: brightness(1.06);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.secondary-links {' + NCHAR(10) + N'  display: flex;' + NCHAR(10) + N'  flex-wrap: wrap;' + NCHAR(10) + N'  align-items: center;' + NCHAR(10) + N'  justify-content: center;' + NCHAR(10) + N'  gap: 14px;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.link-btn {' + NCHAR(10) + N'  background: none;' + NCHAR(10) + N'  border: none;' + NCHAR(10) + N'  color: var(--muted);' + NCHAR(10) + N'  font-size: 12.5px;' + NCHAR(10) + N'  cursor: pointer;' + NCHAR(10) + N'  text-decoration: underline;' + NCHAR(10) + N'  text-underline-offset: 3px;' + NCHAR(10) + N'  text-decoration-color: rgba(235, 208, 160, 0.45);' + NCHAR(10) + N'  transition: color 0.2s ease;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.link-btn:hover {' + NCHAR(10) + N'  color: var(--gold-bright);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.hint-note {' + NCHAR(10) + N'  position: relative;' + NCHAR(10) + N'  z-index: 2;' + NCHAR(10) + N'  margin-top: 10px;' + NCHAR(10) + N'  font-size: 11px;' + NCHAR(10) + N'  color: rgba(235, 208, 160, 0.68);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Toast thông báo */' + NCHAR(10) + N'.toast {' + NCHAR(10) + N'  position: fixed;' + NCHAR(10) + N'  left: 50%;' + NCHAR(10) + N'  bottom: 20px;' + NCHAR(10) + N'  transform: translate(-50%, 20px);' + NCHAR(10) + N'  padding: 9px 16px;' + NCHAR(10) + N'  border-radius: 999px;' + NCHAR(10) + N'  background: rgba(34, 4, 7, 0.95);' + NCHAR(10) + N'  border: 1px solid rgba(245, 215, 142, 0.52);' + NCHAR(10) + N'  color: var(--gold-bright);' + NCHAR(10) + N'  font-size: 13px;' + NCHAR(10) + N'  font-weight: 500;' + NCHAR(10) + N'  opacity: 0;' + NCHAR(10) + N'  pointer-events: none;' + NCHAR(10) + N'  z-index: 20;' + NCHAR(10) + N'  transition: opacity 0.25s ease, transform 0.25s ease;' + NCHAR(10) + N'  max-width: calc(100% - 32px);' + NCHAR(10) + N'  text-align: center;' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'.toast.show {' + NCHAR(10) + N'  opacity: 1;' + NCHAR(10) + N'  transform: translate(-50%, 0);' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Tự ẩn câu đối khi màn hình hoặc khung preview hẹp */' + NCHAR(10) + N'@media (max-width: 920px) {' + NCHAR(10) + N'  .couplet {' + NCHAR(10) + N'    display: none;' + NCHAR(10) + N'  }' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'@media (max-width: 480px) {' + NCHAR(10) + N'  .lantern {' + NCHAR(10) + N'    width: 40px;' + NCHAR(10) + N'    opacity: 0.9;' + NCHAR(10) + N'  }' + NCHAR(10) + N'  .lantern-left { left: 4px; }' + NCHAR(10) + N'  .lantern-right { right: 4px; }' + NCHAR(10) + N'  .tet-card {' + NCHAR(10) + N'    border-radius: 18px;' + NCHAR(10) + N'    padding: 20px 16px 16px;' + NCHAR(10) + N'  }' + NCHAR(10) + N'  .tet-card::before { inset: 7px; border-radius: 12px; }' + NCHAR(10) + N'  .close-btn { top: 12px; right: 12px; width: 30px; height: 30px; font-size: 17px; }' + NCHAR(10) + N'  .zodiac-medallion { width: 138px; height: 138px; }' + NCHAR(10) + N'  .zodiac-seal { width: 38px; height: 38px; right: 0; bottom: 8px; }' + NCHAR(10) + N'  .zodiac-seal strong { font-size: 10.5px; }' + NCHAR(10) + N'}' + NCHAR(10) + NCHAR(10) + N'/* Tôn trọng cài đặt giảm chuyển động */' + NCHAR(10) + N'@media (prefers-reduced-motion: reduce) {' + NCHAR(10) + N'  .petal, .lantern, .title, .tet-card, .bg-sunburst,' + NCHAR(10) + N'  .ring-outer, .ring-mid, .zodiac-medallion {' + NCHAR(10) + N'    animation: none !important;' + NCHAR(10) + N'  }' + NCHAR(10) + N'  .css-petals, .bg-sunburst {' + NCHAR(10) + N'    display: none;' + NCHAR(10) + N'  }' + NCHAR(10) + N'  .title {' + NCHAR(10) + N'    color: var(--gold-bright);' + NCHAR(10) + N'    background: none;' + NCHAR(10) + N'  }' + NCHAR(10) + N'}', 'HOME_ONLY', 'ONCE_PER_SESSION', 1, 10, NULL, NULL, '2026-12-19T02:46:43.3241880', '2026-12-19T03:51:35.6294387', CAST(N'' AS NVARCHAR(MAX)) + N'(function () {' + NCHAR(10) + N'  "use strict";' + NCHAR(10) + NCHAR(10) + N'  /* Chỉnh nhanh nội dung chiến dịch Năm Mùi tại đây */' + NCHAR(10) + N'  var CONFIG = {' + NCHAR(10) + N'    ctaUrl: "/products",' + NCHAR(10) + N'    voucherCode: "DINHMUI2027",' + NCHAR(10) + N'    wishes: [' + NCHAR(10) + N'      "Đinh Mùi cát tường — Vạn sự hanh thông, bứt phá mọi mục tiêu lớn!",' + NCHAR(10) + N'      "Tam dương khai thái — Gia đạo bình an, tài lộc sung túc cả năm!",' + NCHAR(10) + N'      "Xuân sang năm Mùi — Phong độ đỉnh cao, gặp nhiều quý nhân phù trợ!",' + NCHAR(10) + N'      "Bính lộc khai xuân — Sức khỏe dồi dào, niềm vui ngập tràn mỗi ngày!",' + NCHAR(10) + N'      "Năm mới Đinh Mùi — Sự nghiệp thăng hoa, vững vàng đón thành công!"' + NCHAR(10) + N'    ],' + NCHAR(10) + N'    medallionBlessings: [' + NCHAR(10) + N'      "Lộc Xuân Đinh Mùi gõ cửa — Bình an & thịnh vượng!",' + NCHAR(10) + N'      "Chạm linh vật Dê vàng — Rước may mắn đầu năm 2027!",' + NCHAR(10) + N'      "Tân Xuân cát lợi — Phong cách rạng rỡ suốt 365 ngày!"' + NCHAR(10) + N'    ]' + NCHAR(10) + N'  };' + NCHAR(10) + NCHAR(10) + N'  var reducedMotion =' + NCHAR(10) + N'    window.matchMedia &&' + NCHAR(10) + N'    window.matchMedia("(prefers-reduced-motion: reduce)").matches;' + NCHAR(10) + NCHAR(10) + N'  var medallion = document.getElementById("zodiac-medallion");' + NCHAR(10) + N'  var btnClose = document.getElementById("btn-close");' + NCHAR(10) + N'  var btnDismiss = document.getElementById("btn-dismiss");' + NCHAR(10) + N'  var btnDontShow = document.getElementById("btn-dont-show");' + NCHAR(10) + N'  var btnCta = document.getElementById("btn-cta");' + NCHAR(10) + N'  var btnLixi = document.getElementById("btn-lixi");' + NCHAR(10) + N'  var lixiLabel = document.getElementById("lixi-label");' + NCHAR(10) + N'  var lixiResult = document.getElementById("lixi-result");' + NCHAR(10) + N'  var wishText = document.getElementById("wish-text");' + NCHAR(10) + N'  var voucherEl = document.getElementById("voucher-code");' + NCHAR(10) + N'  var btnCopy = document.getElementById("btn-copy");' + NCHAR(10) + N'  var toast = document.getElementById("toast");' + NCHAR(10) + NCHAR(10) + N'  if (lixiResult) lixiResult.classList.add("hidden");' + NCHAR(10) + N'  if (voucherEl) voucherEl.textContent = CONFIG.voucherCode;' + NCHAR(10) + N'  if (btnCta) btnCta.setAttribute("href", CONFIG.ctaUrl);' + NCHAR(10) + NCHAR(10) + N'  var toastTimer = null;' + NCHAR(10) + N'  function showToast(message) {' + NCHAR(10) + N'    if (!toast) return;' + NCHAR(10) + N'    toast.textContent = message;' + NCHAR(10) + N'    toast.classList.add("show");' + NCHAR(10) + N'    clearTimeout(toastTimer);' + NCHAR(10) + N'    toastTimer = setTimeout(function () {' + NCHAR(10) + N'      toast.classList.remove("show");' + NCHAR(10) + N'    }, 2400);' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  /* Giao tiếp với trang chính StyleStore qua postMessage */' + NCHAR(10) + N'  function sendToParent(type, payload) {' + NCHAR(10) + N'    try {' + NCHAR(10) + N'      if (window.parent && window.parent !== window) {' + NCHAR(10) + N'        window.parent.postMessage(Object.assign({ type: type }, payload || {}), "*");' + NCHAR(10) + N'        return true;' + NCHAR(10) + N'      }' + NCHAR(10) + N'    } catch (err) {' + NCHAR(10) + N'      /* Bỏ qua nếu iframe hạn chế */' + NCHAR(10) + N'    }' + NCHAR(10) + N'    return false;' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  function handleClose(actionType) {' + NCHAR(10) + N'    var sent = sendToParent(actionType);' + NCHAR(10) + N'    if (!sent) {' + NCHAR(10) + N'      showToast(' + NCHAR(10) + N'        actionType === "SEASONAL_DONT_SHOW_TODAY"' + NCHAR(10) + N'          ? "Đã gửi tín hiệu: Không hiện lại hôm nay"' + NCHAR(10) + N'          : "Đã gửi tín hiệu: Đóng thông báo"' + NCHAR(10) + N'      );' + NCHAR(10) + N'    }' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  if (btnClose) btnClose.addEventListener("click", function () { handleClose("SEASONAL_CLOSE"); });' + NCHAR(10) + N'  if (btnDismiss) btnDismiss.addEventListener("click", function () { handleClose("SEASONAL_CLOSE"); });' + NCHAR(10) + N'  if (btnDontShow) {' + NCHAR(10) + N'    btnDontShow.addEventListener("click", function () {' + NCHAR(10) + N'      handleClose("SEASONAL_DONT_SHOW_TODAY");' + NCHAR(10) + N'    });' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  if (btnCta) {' + NCHAR(10) + N'    btnCta.addEventListener("click", function (e) {' + NCHAR(10) + N'      var sent = sendToParent("SEASONAL_CTA", { url: CONFIG.ctaUrl });' + NCHAR(10) + N'      if (sent) {' + NCHAR(10) + N'        e.preventDefault();' + NCHAR(10) + N'      }' + NCHAR(10) + N'    });' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  document.addEventListener("keydown", function (e) {' + NCHAR(10) + N'    if (e.key === "Escape") handleClose("SEASONAL_CLOSE");' + NCHAR(10) + N'  });' + NCHAR(10) + NCHAR(10) + N'  /* Chạm linh vật Dê vàng để bắn pháo hoa vàng rực */' + NCHAR(10) + N'  var blessingIndex = 0;' + NCHAR(10) + N'  if (medallion) {' + NCHAR(10) + N'    medallion.addEventListener("click", function () {' + NCHAR(10) + N'      var rect = medallion.getBoundingClientRect();' + NCHAR(10) + N'      var cx = rect.left + rect.width / 2;' + NCHAR(10) + N'      var cy = rect.top + rect.height / 2;' + NCHAR(10) + N'      spawnBurst(cx, cy, 42, true);' + NCHAR(10) + N'      setTimeout(function () { spawnBurst(cx - 56, cy - 30, 22, true); }, 140);' + NCHAR(10) + N'      setTimeout(function () { spawnBurst(cx + 56, cy - 28, 22, true); }, 260);' + NCHAR(10) + N'      showToast(CONFIG.medallionBlessings[blessingIndex % CONFIG.medallionBlessings.length]);' + NCHAR(10) + N'      blessingIndex++;' + NCHAR(10) + N'    });' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  /* Mở lì xì / gieo lời chúc Năm Mùi */' + NCHAR(10) + N'  var lastWishIndex = -1;' + NCHAR(10) + N'  if (btnLixi) {' + NCHAR(10) + N'    btnLixi.addEventListener("click", function () {' + NCHAR(10) + N'      var idx = Math.floor(Math.random() * CONFIG.wishes.length);' + NCHAR(10) + N'      if (CONFIG.wishes.length > 1 && idx === lastWishIndex) {' + NCHAR(10) + N'        idx = (idx + 1) % CONFIG.wishes.length;' + NCHAR(10) + N'      }' + NCHAR(10) + N'      lastWishIndex = idx;' + NCHAR(10) + N'      if (wishText) wishText.textContent = CONFIG.wishes[idx];' + NCHAR(10) + N'      if (lixiResult) lixiResult.classList.remove("hidden");' + NCHAR(10) + N'      if (lixiLabel) lixiLabel.textContent = "Hái thêm lời chúc Đinh Mùi";' + NCHAR(10) + NCHAR(10) + N'      var rect = btnLixi.getBoundingClientRect();' + NCHAR(10) + N'      spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 34, true);' + NCHAR(10) + N'      showToast("Chúc mừng Xuân Đinh Mùi 2027!");' + NCHAR(10) + N'    });' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  /* Sao chép mã ưu đãi (có fallback trong iframe sandbox) */' + NCHAR(10) + N'  function copyText(text) {' + NCHAR(10) + N'    if (navigator.clipboard && navigator.clipboard.writeText) {' + NCHAR(10) + N'      return navigator.clipboard.writeText(text).then(' + NCHAR(10) + N'        function () { return true; },' + NCHAR(10) + N'        function () { return legacyCopy(text); }' + NCHAR(10) + N'      );' + NCHAR(10) + N'    }' + NCHAR(10) + N'    return Promise.resolve(legacyCopy(text));' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  function legacyCopy(text) {' + NCHAR(10) + N'    try {' + NCHAR(10) + N'      var ta = document.createElement("textarea");' + NCHAR(10) + N'      ta.value = text;' + NCHAR(10) + N'      ta.setAttribute("readonly", "");' + NCHAR(10) + N'      ta.style.position = "fixed";' + NCHAR(10) + N'      ta.style.opacity = "0";' + NCHAR(10) + N'      document.body.appendChild(ta);' + NCHAR(10) + N'      ta.select();' + NCHAR(10) + N'      var ok = document.execCommand("copy");' + NCHAR(10) + N'      document.body.removeChild(ta);' + NCHAR(10) + N'      return ok;' + NCHAR(10) + N'    } catch (err) {' + NCHAR(10) + N'      return false;' + NCHAR(10) + N'    }' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  if (btnCopy) {' + NCHAR(10) + N'    btnCopy.addEventListener("click", function () {' + NCHAR(10) + N'      copyText(CONFIG.voucherCode).then(function (ok) {' + NCHAR(10) + N'        showToast(' + NCHAR(10) + N'          ok' + NCHAR(10) + N'            ? "Đã sao chép mã: " + CONFIG.voucherCode' + NCHAR(10) + N'            : "Chọn và sao chép mã: " + CONFIG.voucherCode' + NCHAR(10) + N'        );' + NCHAR(10) + N'      });' + NCHAR(10) + N'    });' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  /* Pháo hoa vàng trên canvas */' + NCHAR(10) + N'  var canvas = document.getElementById("fx-canvas");' + NCHAR(10) + N'  var ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;' + NCHAR(10) + N'  var particles = [];' + NCHAR(10) + N'  var w = 0;' + NCHAR(10) + N'  var h = 0;' + NCHAR(10) + N'  var rafId = null;' + NCHAR(10) + NCHAR(10) + N'  function resizeCanvas() {' + NCHAR(10) + N'    if (!canvas || !ctx) return;' + NCHAR(10) + N'    var dpr = Math.min(window.devicePixelRatio || 1, 2);' + NCHAR(10) + N'    w = window.innerWidth;' + NCHAR(10) + N'    h = window.innerHeight;' + NCHAR(10) + N'    canvas.width = Math.floor(w * dpr);' + NCHAR(10) + N'    canvas.height = Math.floor(h * dpr);' + NCHAR(10) + N'    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  function spawnBurst(x, y, count, goldHeavy) {' + NCHAR(10) + N'    if (!ctx || reducedMotion) return;' + NCHAR(10) + N'    var colors = goldHeavy' + NCHAR(10) + N'      ? ["#fff8d6", "#fae194", "#f0be4f", "#ffd670", "#ffbf7d"]' + NCHAR(10) + N'      : ["#fff4c2", "#f6c95e", "#ff9e7d", "#ffd884", "#f9b4c4"];' + NCHAR(10) + N'    for (var i = 0; i < count; i++) {' + NCHAR(10) + N'      var angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.28;' + NCHAR(10) + N'      var speed = 1.6 + Math.random() * 4.5;' + NCHAR(10) + N'      particles.push({' + NCHAR(10) + N'        x: x,' + NCHAR(10) + N'        y: y,' + NCHAR(10) + N'        vx: Math.cos(angle) * speed,' + NCHAR(10) + N'        vy: Math.sin(angle) * speed - 0.65,' + NCHAR(10) + N'        life: 1,' + NCHAR(10) + N'        decay: 0.013 + Math.random() * 0.015,' + NCHAR(10) + N'        size: 1.8 + Math.random() * 2.5,' + NCHAR(10) + N'        color: colors[Math.floor(Math.random() * colors.length)]' + NCHAR(10) + N'      });' + NCHAR(10) + N'    }' + NCHAR(10) + N'    if (particles.length > 260) {' + NCHAR(10) + N'      particles.splice(0, particles.length - 260);' + NCHAR(10) + N'    }' + NCHAR(10) + N'    if (!rafId) loop();' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  function loop() {' + NCHAR(10) + N'    if (!ctx) return;' + NCHAR(10) + N'    ctx.clearRect(0, 0, w, h);' + NCHAR(10) + N'    for (var i = particles.length - 1; i >= 0; i--) {' + NCHAR(10) + N'      var p = particles[i];' + NCHAR(10) + N'      p.x += p.vx;' + NCHAR(10) + N'      p.y += p.vy;' + NCHAR(10) + N'      p.vy += 0.068;' + NCHAR(10) + N'      p.vx *= 0.985;' + NCHAR(10) + N'      p.life -= p.decay;' + NCHAR(10) + N'      if (p.life <= 0) {' + NCHAR(10) + N'        particles.splice(i, 1);' + NCHAR(10) + N'        continue;' + NCHAR(10) + N'      }' + NCHAR(10) + N'      ctx.globalAlpha = Math.max(0, p.life);' + NCHAR(10) + N'      ctx.fillStyle = p.color;' + NCHAR(10) + N'      ctx.beginPath();' + NCHAR(10) + N'      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);' + NCHAR(10) + N'      ctx.fill();' + NCHAR(10) + N'    }' + NCHAR(10) + N'    ctx.globalAlpha = 1;' + NCHAR(10) + N'    if (particles.length > 0) {' + NCHAR(10) + N'      rafId = requestAnimationFrame(loop);' + NCHAR(10) + N'    } else {' + NCHAR(10) + N'      rafId = null;' + NCHAR(10) + N'    }' + NCHAR(10) + N'  }' + NCHAR(10) + NCHAR(10) + N'  if (canvas && ctx && !reducedMotion) {' + NCHAR(10) + N'    resizeCanvas();' + NCHAR(10) + N'    window.addEventListener("resize", resizeCanvas);' + NCHAR(10) + NCHAR(10) + N'    document.addEventListener("click", function (e) {' + NCHAR(10) + N'      if (e.target && e.target.closest && e.target.closest("button, a, .tet-card")) return;' + NCHAR(10) + N'      spawnBurst(e.clientX, e.clientY, 26, false);' + NCHAR(10) + N'    });' + NCHAR(10) + NCHAR(10) + N'    /* Bắn pháo hoa khai xuân khi mới mở */' + NCHAR(10) + N'    setTimeout(function () { spawnBurst(w * 0.2, h * 0.28, 24, true); }, 280);' + NCHAR(10) + N'    setTimeout(function () { spawnBurst(w * 0.8, h * 0.26, 24, true); }, 620);' + NCHAR(10) + N'  }' + NCHAR(10) + N'})();', 'FULLSCREEN');
SET IDENTITY_INSERT [dbo].[Site_Announcements] OFF;
DBCC CHECKIDENT (N'dbo.Site_Announcements', RESEED) WITH NO_INFOMSGS;
GO

/* ---------- [vn_provinces_metadata] (1 dòng) ---------- */
IF NOT EXISTS (SELECT 1 FROM [dbo].[vn_provinces_metadata] WHERE [dataset_version] = N'v5.2.0')
    INSERT INTO [dbo].[vn_provinces_metadata] ([dataset_version], [latest_decree], [generated_at]) VALUES (N'v5.2.0', N'388/NQ-UBTVQH16', '2026-09-20T13:13:17.0000000');
GO

/* ---------- [provinces] (34 dòng) ---------- */
INSERT INTO [dbo].[provinces] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code_prefix], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code_prefix], src.[administrative_unit_id]
FROM (VALUES
    (N'01', N'Hà Nội', N'Hanoi', N'Thành phố Hà Nội', N'Hanoi City', N'ha_noi', N'10, 11, 12, 13, 14', 1),
    (N'04', N'Cao Bằng', N'Cao Bang', N'Tỉnh Cao Bằng', N'Cao Bang Province', N'cao_bang', N'21', 2),
    (N'08', N'Tuyên Quang', N'Tuyen Quang', N'Tỉnh Tuyên Quang', N'Tuyen Quang Province', N'tuyen_quang', N'20, 22', 2),
    (N'11', N'Điện Biên', N'Dien Bien', N'Tỉnh Điện Biên', N'Dien Bien Province', N'dien_bien', N'32', 2),
    (N'12', N'Lai Châu', N'Lai Chau', N'Tỉnh Lai Châu', N'Lai Chau Province', N'lai_chau', N'30', 2),
    (N'14', N'Sơn La', N'Son La', N'Tỉnh Sơn La', N'Son La Province', N'son_la', N'34', 2),
    (N'15', N'Lào Cai', N'Lao Cai', N'Tỉnh Lào Cai', N'Lao Cai Province', N'lao_cai', N'31, 33', 2),
    (N'19', N'Thái Nguyên', N'Thai Nguyen', N'Tỉnh Thái Nguyên', N'Thai Nguyen Province', N'thai_nguyen', N'23, 24', 2),
    (N'20', N'Lạng Sơn', N'Lang Son', N'Tỉnh Lạng Sơn', N'Lang Son Province', N'lang_son', N'25', 2),
    (N'22', N'Quảng Ninh', N'Quang Ninh', N'Thành phố Quảng Ninh', N'Quang Ninh City', N'quang_ninh', N'01, 02', 1),
    (N'24', N'Bắc Ninh', N'Bac Ninh', N'Thành phố Bắc Ninh', N'Bac Ninh City', N'bac_ninh', N'16, 26', 1),
    (N'25', N'Phú Thọ', N'Phu Tho', N'Tỉnh Phú Thọ', N'Phu Tho Province', N'phu_tho', N'15, 35, 36', 2),
    (N'31', N'Hải Phòng', N'Haiphong', N'Thành phố Hải Phòng', N'Haiphong City', N'hai_phong', N'03, 04, 05', 1),
    (N'33', N'Hưng Yên', N'Hung Yen', N'Tỉnh Hưng Yên', N'Hung Yen Province', N'hung_yen', N'06, 17', 2),
    (N'37', N'Ninh Bình', N'Ninh Binh', N'Tỉnh Ninh Bình', N'Ninh Binh Province', N'ninh_binh', N'07, 08, 18', 2),
    (N'38', N'Thanh Hoá', N'Thanh Hoa', N'Tỉnh Thanh Hoá', N'Thanh Hoa Province', N'thanh_hoa', N'40, 41, 42', 2),
    (N'40', N'Nghệ An', N'Nghe An', N'Tỉnh Nghệ An', N'Nghe An Province', N'nghe_an', N'43, 44', 2),
    (N'42', N'Hà Tĩnh', N'Ha Tinh', N'Tỉnh Hà Tĩnh', N'Ha Tinh Province', N'ha_tinh', N'45, 46', 2),
    (N'44', N'Quảng Trị', N'Quang Tri', N'Tỉnh Quảng Trị', N'Quang Tri Province', N'quang_tri', N'47, 48', 2),
    (N'46', N'Huế', N'Hue', N'Thành phố Huế', N'Hue City', N'hue', N'49', 1),
    (N'48', N'Đà Nẵng', N'Da Nang', N'Thành phố Đà Nẵng', N'Da Nang City', N'da_nang', N'50, 51, 52', 1),
    (N'51', N'Quảng Ngãi', N'Quang Ngai', N'Tỉnh Quảng Ngãi', N'Quang Ngai Province', N'quang_ngai', N'53, 54, 60', 2),
    (N'52', N'Gia Lai', N'Gia Lai', N'Tỉnh Gia Lai', N'Gia Lai Province', N'gia_lai', N'55, 61, 62', 2),
    (N'56', N'Khánh Hoà', N'Khanh Hoa', N'Tỉnh Khánh Hoà', N'Khanh Hoa Province', N'khanh_hoa', N'57, 59', 2),
    (N'66', N'Đắk Lắk', N'Dak Lak', N'Tỉnh Đắk Lắk', N'Dak Lak Province', N'dak_lak', N'56, 63, 64', 2),
    (N'68', N'Lâm Đồng', N'Lam Dong', N'Tỉnh Lâm Đồng', N'Lam Dong Province', N'lam_dong', N'65, 66, 77', 2),
    (N'75', N'Đồng Nai', N'Dong Nai', N'Thành phố Đồng Nai', N'Dong Nai City', N'dong_nai', N'67, 76', 1),
    (N'79', N'Hồ Chí Minh', N'Ho Chi Minh', N'Thành phố Hồ Chí Minh', N'Ho Chi Minh City', N'ho_chi_minh', N'70, 71, 72, 73, 74, 75, 78', 1),
    (N'80', N'Tây Ninh', N'Tay Ninh', N'Tỉnh Tây Ninh', N'Tay Ninh Province', N'tay_ninh', N'80, 82, 83', 2),
    (N'82', N'Đồng Tháp', N'Dong Thap', N'Tỉnh Đồng Tháp', N'Dong Thap Province', N'dong_thap', N'81, 84', 2),
    (N'86', N'Vĩnh Long', N'Vinh Long', N'Tỉnh Vĩnh Long', N'Vinh Long Province', N'vinh_long', N'85, 86, 87', 2),
    (N'91', N'An Giang', N'An Giang', N'Tỉnh An Giang', N'An Giang Province', N'an_giang', N'90, 91, 92', 2),
    (N'92', N'Cần Thơ', N'Can Tho', N'Thành phố Cần Thơ', N'Can Tho City', N'can_tho', N'94, 95, 96', 1),
    (N'96', N'Cà Mau', N'Ca Mau', N'Tỉnh Cà Mau', N'Ca Mau Province', N'ca_mau', N'97, 98', 2)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code_prefix], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[provinces] AS t WHERE t.[code] = src.[code]);

GO

/* ---------- [wards] (3321 dòng) ---------- */
INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'00004', N'Ba Đình', N'Ba Dinh', N'Phường Ba Đình', N'Ba Dinh Ward', N'ba_dinh', N'11120', N'01', 3),
    (N'00008', N'Ngọc Hà', N'Ngoc Ha', N'Phường Ngọc Hà', N'Ngoc Ha Ward', N'ngoc_ha', N'11119', N'01', 3),
    (N'00025', N'Giảng Võ', N'Giang Vo', N'Phường Giảng Võ', N'Giang Vo Ward', N'giang_vo', N'11110', N'01', 3),
    (N'00070', N'Hoàn Kiếm', N'Hoan Kiem', N'Phường Hoàn Kiếm', N'Hoan Kiem Ward', N'hoan_kiem', N'11024', N'01', 3),
    (N'00082', N'Cửa Nam', N'Cua Nam', N'Phường Cửa Nam', N'Cua Nam Ward', N'cua_nam', N'11018', N'01', 3),
    (N'00091', N'Phú Thượng', N'Phu Thuong', N'Phường Phú Thượng', N'Phu Thuong Ward', N'phu_thuong', N'11210', N'01', 3),
    (N'00097', N'Hồng Hà', N'Hong Ha', N'Phường Hồng Hà', N'Hong Ha Ward', N'hong_ha', N'11025', N'01', 3),
    (N'00103', N'Tây Hồ', N'Tay Ho', N'Phường Tây Hồ', N'Tay Ho Ward', N'tay_ho', N'11214', N'01', 3),
    (N'00118', N'Bồ Đề', N'Bo De', N'Phường Bồ Đề', N'Bo De Ward', N'bo_de', N'11813', N'01', 3),
    (N'00127', N'Việt Hưng', N'Viet Hung', N'Phường Việt Hưng', N'Viet Hung Ward', N'viet_hung', N'11806', N'01', 3),
    (N'00136', N'Phúc Lợi', N'Phuc Loi', N'Phường Phúc Lợi', N'Phuc Loi Ward', N'phuc_loi', N'11817', N'01', 3),
    (N'00145', N'Long Biên', N'Long Bien', N'Phường Long Biên', N'Long Bien Ward', N'long_bien', N'11814', N'01', 3),
    (N'00160', N'Nghĩa Đô', N'Nghia Do', N'Phường Nghĩa Đô', N'Nghia Do Ward', N'nghia_do', N'11307', N'01', 3),
    (N'00166', N'Cầu Giấy', N'Cau Giay', N'Phường Cầu Giấy', N'Cau Giay Ward', N'cau_giay', N'11314', N'01', 3),
    (N'00175', N'Yên Hoà', N'Yen Hoa', N'Phường Yên Hoà', N'Yen Hoa Ward', N'yen_hoa', N'11312', N'01', 3),
    (N'00190', N'Ô Chợ Dừa', N'O Cho Dua', N'Phường Ô Chợ Dừa', N'O Cho Dua Ward', N'o_cho_dua', N'11511', N'01', 3),
    (N'00199', N'Láng', N'Lang', N'Phường Láng', N'Lang Ward', N'lang', N'11528', N'01', 3),
    (N'00226', N'Văn Miếu - Quốc Tử Giám', N'Van Mieu - Quoc Tu Giam', N'Phường Văn Miếu - Quốc Tử Giám', N'Van Mieu - Quoc Tu Giam Ward', N'van_mieu_quoc_tu_giam', N'11508', N'01', 3),
    (N'00229', N'Kim Liên', N'Kim Lien', N'Phường Kim Liên', N'Kim Lien Ward', N'kim_lien', N'11520', N'01', 3),
    (N'00235', N'Đống Đa', N'Dong Da', N'Phường Đống Đa', N'Dong Da Ward', N'dong_da', N'11527', N'01', 3),
    (N'00256', N'Hai Bà Trưng', N'Hai Ba Trung', N'Phường Hai Bà Trưng', N'Hai Ba Trung Ward', N'hai_ba_trung', N'11626', N'01', 3),
    (N'00283', N'Vĩnh Tuy', N'Vinh Tuy', N'Phường Vĩnh Tuy', N'Vinh Tuy Ward', N'vinh_tuy', N'11622', N'01', 3),
    (N'00292', N'Bạch Mai', N'Bach Mai', N'Phường Bạch Mai', N'Bach Mai Ward', N'bach_mai', N'11618', N'01', 3),
    (N'00301', N'Vĩnh Hưng', N'Vinh Hung', N'Phường Vĩnh Hưng', N'Vinh Hung Ward', N'vinh_hung', N'11712', N'01', 3),
    (N'00316', N'Định Công', N'Dinh Cong', N'Phường Định Công', N'Dinh Cong Ward', N'dinh_cong', N'11717', N'01', 3),
    (N'00322', N'Tương Mai', N'Tuong Mai', N'Phường Tương Mai', N'Tuong Mai Ward', N'tuong_mai', N'11715', N'01', 3),
    (N'00328', N'Lĩnh Nam', N'Linh Nam', N'Phường Lĩnh Nam', N'Linh Nam Ward', N'linh_nam', N'11709', N'01', 3),
    (N'00331', N'Hoàng Mai', N'Hoang Mai', N'Phường Hoàng Mai', N'Hoang Mai Ward', N'hoang_mai', N'11720', N'01', 3),
    (N'00337', N'Hoàng Liệt', N'Hoang Liet', N'Phường Hoàng Liệt', N'Hoang Liet Ward', N'hoang_liet', N'11719', N'01', 3),
    (N'00340', N'Yên Sở', N'Yen So', N'Phường Yên Sở', N'Yen So Ward', N'yen_so', N'11707', N'01', 3),
    (N'00352', N'Phương Liệt', N'Phuong Liet', N'Phường Phương Liệt', N'Phuong Liet Ward', N'phuong_liet', N'11412', N'01', 3),
    (N'00364', N'Khương Đình', N'Khuong Dinh', N'Phường Khương Đình', N'Khuong Dinh Ward', N'khuong_dinh', N'11410', N'01', 3),
    (N'00367', N'Thanh Xuân', N'Thanh Xuan', N'Phường Thanh Xuân', N'Thanh Xuan Ward', N'thanh_xuan', N'11417', N'01', 3),
    (N'00376', N'Sóc Sơn', N'Soc Son', N'Xã Sóc Sơn', N'Soc Son Commune', N'soc_son', N'12206', N'01', 4),
    (N'00382', N'Kim Anh', N'Kim Anh', N'Xã Kim Anh', N'Kim Anh Commune', N'kim_anh', N'12234', N'01', 4),
    (N'00385', N'Trung Giã', N'Trung Gia', N'Xã Trung Giã', N'Trung Gia Commune', N'trung_gia', N'12210', N'01', 4),
    (N'00430', N'Đa Phúc', N'Da Phuc', N'Xã Đa Phúc', N'Da Phuc Commune', N'da_phuc', N'12232', N'01', 4),
    (N'00433', N'Nội Bài', N'Noi Bai', N'Xã Nội Bài', N'Noi Bai Commune', N'noi_bai', N'12233', N'01', 4),
    (N'00454', N'Đông Anh', N'Dong Anh', N'Xã Đông Anh', N'Dong Anh Commune', N'dong_anh', N'12306', N'01', 4),
    (N'00466', N'Phúc Thịnh', N'Phuc Thinh', N'Xã Phúc Thịnh', N'Phuc Thinh Commune', N'phuc_thinh', N'12331', N'01', 4),
    (N'00475', N'Thư Lâm', N'Thu Lam', N'Xã Thư Lâm', N'Thu Lam Commune', N'thu_lam', N'12330', N'01', 4),
    (N'00493', N'Thiên Lộc', N'Thien Loc', N'Xã Thiên Lộc', N'Thien Loc Commune', N'thien_loc', N'12332', N'01', 4),
    (N'00508', N'Vĩnh Thanh', N'Vinh Thanh', N'Xã Vĩnh Thanh', N'Vinh Thanh Commune', N'vinh_thanh', N'12333', N'01', 4),
    (N'00541', N'Phù Đổng', N'Phu Dong', N'Xã Phù Đổng', N'Phu Dong Commune', N'phu_dong', N'12413', N'01', 4),
    (N'00562', N'Thuận An', N'Thuan An', N'Xã Thuận An', N'Thuan An Commune', N'thuan_an', N'12429', N'01', 4),
    (N'00565', N'Gia Lâm', N'Gia Lam', N'Xã Gia Lâm', N'Gia Lam Commune', N'gia_lam', N'12428', N'01', 4),
    (N'00577', N'Bát Tràng', N'Bat Trang', N'Xã Bát Tràng', N'Bat Trang Commune', N'bat_trang', N'12423', N'01', 4),
    (N'00592', N'Từ Liêm', N'Tu Liem', N'Phường Từ Liêm', N'Tu Liem Ward', N'tu_liem', N'12016', N'01', 3),
    (N'00598', N'Thượng Cát', N'Thuong Cat', N'Phường Thượng Cát', N'Thuong Cat Ward', N'thuong_cat', N'11912', N'01', 3),
    (N'00602', N'Đông Ngạc', N'Dong Ngac', N'Phường Đông Ngạc', N'Dong Ngac Ward', N'dong_ngac', N'11909', N'01', 3),
    (N'00611', N'Xuân Đỉnh', N'Xuan Dinh', N'Phường Xuân Đỉnh', N'Xuan Dinh Ward', N'xuan_dinh', N'11908', N'01', 3),
    (N'00613', N'Tây Tựu', N'Tay Tuu', N'Phường Tây Tựu', N'Tay Tuu Ward', N'tay_tuu', N'11914', N'01', 3),
    (N'00619', N'Phú Diễn', N'Phu Dien', N'Phường Phú Diễn', N'Phu Dien Ward', N'phu_dien', N'11916', N'01', 3),
    (N'00622', N'Xuân Phương', N'Xuan Phuong', N'Phường Xuân Phương', N'Xuan Phuong Ward', N'xuan_phuong', N'12008', N'01', 3),
    (N'00634', N'Tây Mỗ', N'Tay Mo', N'Phường Tây Mỗ', N'Tay Mo Ward', N'tay_mo', N'12009', N'01', 3),
    (N'00637', N'Đại Mỗ', N'Dai Mo', N'Phường Đại Mỗ', N'Dai Mo Ward', N'dai_mo', N'12010', N'01', 3),
    (N'00640', N'Thanh Trì', N'Thanh Tri', N'Xã Thanh Trì', N'Thanh Tri Commune', N'thanh_tri', N'12522', N'01', 4),
    (N'00643', N'Thanh Liệt', N'Thanh Liet', N'Phường Thanh Liệt', N'Thanh Liet Ward', N'thanh_liet', N'12510', N'01', 3),
    (N'00664', N'Đại Thanh', N'Dai Thanh', N'Xã Đại Thanh', N'Dai Thanh Commune', N'dai_thanh', N'12523', N'01', 4),
    (N'00679', N'Ngọc Hồi', N'Ngoc Hoi', N'Xã Ngọc Hồi', N'Ngoc Hoi Commune', N'ngoc_hoi', N'12516', N'01', 4),
    (N'00685', N'Nam Phù', N'Nam Phu', N'Xã Nam Phù', N'Nam Phu Commune', N'nam_phu', N'12524', N'01', 4),
    (N'00691', N'Hà Giang 2', N'Ha Giang 2', N'Phường Hà Giang 2', N'Ward Ha Giang 2', N'ha_giang_2', N'20115', N'08', 3),
    (N'00694', N'Hà Giang 1', N'Ha Giang 1', N'Phường Hà Giang 1', N'Ward Ha Giang 1', N'ha_giang_1', N'20114', N'08', 3),
    (N'00700', N'Ngọc Đường', N'Ngoc Duong', N'Xã Ngọc Đường', N'Ngoc Duong Commune', N'ngoc_duong', N'20108', N'08', 4),
    (N'00706', N'Phú Linh', N'Phu Linh', N'Xã Phú Linh', N'Phu Linh Commune', N'phu_linh', N'20221', N'08', 4),
    (N'00715', N'Lũng Cú', N'Lung Cu', N'Xã Lũng Cú', N'Lung Cu Commune', N'lung_cu', N'20508', N'08', 4),
    (N'00721', N'Đồng Văn', N'Dong Van', N'Xã Đồng Văn', N'Dong Van Commune', N'dong_van', N'20506', N'08', 4),
    (N'00733', N'Sà Phìn', N'Sa Phin', N'Xã Sà Phìn', N'Sa Phin Commune', N'sa_phin', N'20510', N'08', 4),
    (N'00745', N'Phố Bảng', N'Pho Bang', N'Xã Phố Bảng', N'Pho Bang Commune', N'pho_bang', N'20512', N'08', 4),
    (N'00763', N'Lũng Phìn', N'Lung Phin', N'Xã Lũng Phìn', N'Lung Phin Commune', N'lung_phin', N'20518', N'08', 4),
    (N'00769', N'Mèo Vạc', N'Meo Vac', N'Xã Mèo Vạc', N'Meo Vac Commune', N'meo_vac', N'20406', N'08', 4),
    (N'00778', N'Sơn Vĩ', N'Son Vi', N'Xã Sơn Vĩ', N'Son Vi Commune', N'son_vi', N'20423', N'08', 4),
    (N'00787', N'Sủng Máng', N'Sung Mang', N'Xã Sủng Máng', N'Sung Mang Commune', N'sung_mang', N'20413', N'08', 4),
    (N'00802', N'Khâu Vai', N'Khau Vai', N'Xã Khâu Vai', N'Khau Vai Commune', N'khau_vai', N'20418', N'08', 4),
    (N'00808', N'Tát Ngà', N'Tat Nga', N'Xã Tát Ngà', N'Tat Nga Commune', N'tat_nga', N'20419', N'08', 4),
    (N'00817', N'Niêm Sơn', N'Niem Son', N'Xã Niêm Sơn', N'Niem Son Commune', N'niem_son', N'20416', N'08', 4),
    (N'00820', N'Yên Minh', N'Yen Minh', N'Xã Yên Minh', N'Yen Minh Commune', N'yen_minh', N'20306', N'08', 4),
    (N'00829', N'Thắng Mố', N'Thang Mo', N'Xã Thắng Mố', N'Thang Mo Commune', N'thang_mo', N'20310', N'08', 4),
    (N'00832', N'Bạch Đích', N'Bach Dich', N'Xã Bạch Đích', N'Bach Dich Commune', N'bach_dich', N'20312', N'08', 4),
    (N'00847', N'Mậu Duệ', N'Mau Due', N'Xã Mậu Duệ', N'Mau Due Commune', N'mau_due', N'20323', N'08', 4),
    (N'00859', N'Ngọc Long', N'Ngoc Long', N'Xã Ngọc Long', N'Ngoc Long Commune', N'ngoc_long', N'20320', N'08', 4),
    (N'00865', N'Đường Thượng', N'Duong Thuong', N'Xã Đường Thượng', N'Duong Thuong Commune', N'duong_thuong', N'20317', N'08', 4),
    (N'00871', N'Du Già', N'Du Gia', N'Xã Du Già', N'Du Gia Commune', N'du_gia', N'20318', N'08', 4),
    (N'00874', N'Quản Bạ', N'Quan Ba', N'Xã Quản Bạ', N'Quan Ba Commune', N'quan_ba', N'20365', N'08', 4),
    (N'00883', N'Cán Tỷ', N'Can Ty', N'Xã Cán Tỷ', N'Can Ty Commune', N'can_ty', N'20357', N'08', 4),
    (N'00889', N'Nghĩa Thuận', N'Nghia Thuan', N'Xã Nghĩa Thuận', N'Nghia Thuan Commune', N'nghia_thuan', N'20359', N'08', 4),
    (N'00892', N'Tùng Vài', N'Tung Vai', N'Xã Tùng Vài', N'Tung Vai Commune', N'tung_vai', N'20361', N'08', 4),
    (N'00901', N'Lùng Tám', N'Lung Tam', N'Xã Lùng Tám', N'Lung Tam Commune', N'lung_tam', N'20368', N'08', 4),
    (N'00913', N'Vị Xuyên', N'Vi Xuyen', N'Xã Vị Xuyên', N'Vi Xuyen Commune', N'vi_xuyen', N'20206', N'08', 4),
    (N'00919', N'Minh Tân', N'Minh Tan', N'Xã Minh Tân', N'Minh Tan Commune', N'minh_tan', N'20214', N'08', 4),
    (N'00922', N'Thuận Hoà', N'Thuan Hoa', N'Xã Thuận Hoà', N'Thuan Hoa Commune', N'thuan_hoa', N'20213', N'08', 4),
    (N'00925', N'Tùng Bá', N'Tung Ba', N'Xã Tùng Bá', N'Tung Ba Commune', N'tung_ba', N'20212', N'08', 4),
    (N'00928', N'Thanh Thuỷ', N'Thanh Thuy', N'Xã Thanh Thuỷ', N'Thanh Thuy Commune', N'thanh_thuy', N'20215', N'08', 4),
    (N'00937', N'Lao Chải', N'Lao Chai', N'Xã Lao Chải', N'Lao Chai Commune', N'lao_chai', N'20218', N'08', 4),
    (N'00952', N'Cao Bồ', N'Cao Bo', N'Xã Cao Bồ', N'Cao Bo Commune', N'cao_bo', N'20223', N'08', 4),
    (N'00958', N'Thượng Sơn', N'Thuong Son', N'Xã Thượng Sơn', N'Thuong Son Commune', N'thuong_son', N'20224', N'08', 4),
    (N'00967', N'Việt Lâm', N'Viet Lam', N'Xã Việt Lâm', N'Viet Lam Commune', N'viet_lam', N'20226', N'08', 4),
    (N'00970', N'Linh Hồ', N'Linh Ho', N'Xã Linh Hồ', N'Linh Ho Commune', N'linh_ho', N'20209', N'08', 4),
    (N'00976', N'Bạch Ngọc', N'Bach Ngoc', N'Xã Bạch Ngọc', N'Bach Ngoc Commune', N'bach_ngoc', N'20229', N'08', 4),
    (N'00982', N'Minh Sơn', N'Minh Son', N'Xã Minh Sơn', N'Minh Son Commune', N'minh_son', N'20909', N'08', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'00985', N'Giáp Trung', N'Giap Trung', N'Xã Giáp Trung', N'Giap Trung Commune', N'giap_trung', N'20908', N'08', 4),
    (N'00991', N'Bắc Mê', N'Bac Me', N'Xã Bắc Mê', N'Bac Me Commune', N'bac_me', N'20919', N'08', 4),
    (N'00994', N'Minh Ngọc', N'Minh Ngoc', N'Xã Minh Ngọc', N'Minh Ngoc Commune', N'minh_ngoc', N'20911', N'08', 4),
    (N'01006', N'Yên Cường', N'Yen Cuong', N'Xã Yên Cường', N'Yen Cuong Commune', N'yen_cuong', N'20915', N'08', 4),
    (N'01012', N'Đường Hồng', N'Duong Hong', N'Xã Đường Hồng', N'Duong Hong Commune', N'duong_hong', N'20916', N'08', 4),
    (N'01021', N'Hoàng Su Phì', N'Hoang Su Phi', N'Xã Hoàng Su Phì', N'Hoang Su Phi Commune', N'hoang_su_phi', N'20631', N'08', 4),
    (N'01024', N'Bản Máy', N'Ban May', N'Xã Bản Máy', N'Ban May Commune', N'ban_may', N'20613', N'08', 4),
    (N'01033', N'Thàng Tín', N'Thang Tin', N'Xã Thàng Tín', N'Thang Tin Commune', N'thang_tin', N'20612', N'08', 4),
    (N'01051', N'Tân Tiến', N'Tan Tien', N'Xã Tân Tiến', N'Tan Tien Commune', N'tan_tien', N'20607', N'08', 4),
    (N'01057', N'Pờ Ly Ngài', N'Po Ly Ngai', N'Xã Pờ Ly Ngài', N'Po Ly Ngai Commune', N'po_ly_ngai', N'20618', N'08', 4),
    (N'01075', N'Nậm Dịch', N'Nam Dich', N'Xã Nậm Dịch', N'Nam Dich Commune', N'nam_dich', N'20627', N'08', 4),
    (N'01084', N'Hồ Thầu', N'Ho Thau', N'Xã Hồ Thầu', N'Ho Thau Commune', N'ho_thau', N'20621', N'08', 4),
    (N'01090', N'Thông Nguyên', N'Thong Nguyen', N'Xã Thông Nguyên', N'Thong Nguyen Commune', N'thong_nguyen', N'20623', N'08', 4),
    (N'01096', N'Pà Vầy Sủ', N'Pa Vay Su', N'Xã Pà Vầy Sủ', N'Pa Vay Su Commune', N'pa_vay_su', N'20712', N'08', 4),
    (N'01108', N'Xín Mần', N'Xin Man', N'Xã Xín Mần', N'Xin Man Commune', N'xin_man', N'20710', N'08', 4),
    (N'01117', N'Trung Thịnh', N'Trung Thinh', N'Xã Trung Thịnh', N'Trung Thinh Commune', N'trung_thinh', N'20724', N'08', 4),
    (N'01141', N'Nấm Dẩn', N'Nam Dan', N'Xã Nấm Dẩn', N'Nam Dan Commune', N'nam_dan', N'20715', N'08', 4),
    (N'01144', N'Quảng Nguyên', N'Quang Nguyen', N'Xã Quảng Nguyên', N'Quang Nguyen Commune', N'quang_nguyen', N'20718', N'08', 4),
    (N'01147', N'Khuôn Lùng', N'Khuon Lung', N'Xã Khuôn Lùng', N'Khuon Lung Commune', N'khuon_lung', N'20717', N'08', 4),
    (N'01153', N'Bắc Quang', N'Bac Quang', N'Xã Bắc Quang', N'Bac Quang Commune', N'bac_quang', N'20829', N'08', 4),
    (N'01156', N'Vĩnh Tuy', N'Vinh Tuy', N'Xã Vĩnh Tuy', N'Vinh Tuy Commune', N'vinh_tuy', N'20819', N'08', 4),
    (N'01165', N'Đồng Tâm', N'Dong Tam', N'Xã Đồng Tâm', N'Dong Tam Commune', N'dong_tam', N'20808', N'08', 4),
    (N'01171', N'Tân Quang', N'Tan Quang', N'Xã Tân Quang', N'Tan Quang Commune', N'tan_quang', N'20812', N'08', 4),
    (N'01180', N'Bằng Hành', N'Bang Hanh', N'Xã Bằng Hành', N'Bang Hanh Commune', N'bang_hanh', N'20828', N'08', 4),
    (N'01192', N'Liên Hiệp', N'Lien Hiep', N'Xã Liên Hiệp', N'Lien Hiep Commune', N'lien_hiep', N'20824', N'08', 4),
    (N'01201', N'Hùng An', N'Hung An', N'Xã Hùng An', N'Hung An Commune', N'hung_an', N'20820', N'08', 4),
    (N'01216', N'Đồng Yên', N'Dong Yen', N'Xã Đồng Yên', N'Dong Yen Commune', N'dong_yen', N'20816', N'08', 4),
    (N'01225', N'Tiên Nguyên', N'Tien Nguyen', N'Xã Tiên Nguyên', N'Tien Nguyen Commune', N'tien_nguyen', N'20760', N'08', 4),
    (N'01234', N'Yên Thành', N'Yen Thanh', N'Xã Yên Thành', N'Yen Thanh Commune', N'yen_thanh', N'20762', N'08', 4),
    (N'01237', N'Quang Bình', N'Quang Binh', N'Xã Quang Bình', N'Quang Binh Commune', N'quang_binh', N'20771', N'08', 4),
    (N'01243', N'Tân Trịnh', N'Tan Trinh', N'Xã Tân Trịnh', N'Tan Trinh Commune', N'tan_trinh', N'20758', N'08', 4),
    (N'01246', N'Bằng Lang', N'Bang Lang', N'Xã Bằng Lang', N'Bang Lang Commune', N'bang_lang', N'20764', N'08', 4),
    (N'01255', N'Xuân Giang', N'Xuan Giang', N'Xã Xuân Giang', N'Xuan Giang Commune', N'xuan_giang', N'20766', N'08', 4),
    (N'01261', N'Tiên Yên', N'Tien Yen', N'Xã Tiên Yên', N'Tien Yen Commune', N'tien_yen', N'20767', N'08', 4),
    (N'01273', N'Thục Phán', N'Thuc Phan', N'Phường Thục Phán', N'Thuc Phan Ward', N'thuc_phan', N'21117', N'04', 3),
    (N'01279', N'Nùng Trí Cao', N'Nung Tri Cao', N'Phường Nùng Trí Cao', N'Nung Tri Cao Ward', N'nung_tri_cao', N'21118', N'04', 3),
    (N'01288', N'Tân Giang', N'Tan Giang', N'Phường Tân Giang', N'Tan Giang Ward', N'tan_giang', N'21112', N'04', 3),
    (N'01290', N'Bảo Lâm', N'Bao Lam', N'Xã Bảo Lâm', N'Bao Lam Commune', N'bao_lam', N'21420', N'04', 4),
    (N'01294', N'Lý Bôn', N'Ly Bon', N'Xã Lý Bôn', N'Ly Bon Commune', N'ly_bon', N'21410', N'04', 4),
    (N'01297', N'Nam Quang', N'Nam Quang', N'Xã Nam Quang', N'Nam Quang Commune', N'nam_quang', N'21414', N'04', 4),
    (N'01304', N'Quảng Lâm', N'Quang Lam', N'Xã Quảng Lâm', N'Quang Lam Commune', N'quang_lam', N'21416', N'04', 4),
    (N'01318', N'Yên Thổ', N'Yen Tho', N'Xã Yên Thổ', N'Yen Tho Commune', N'yen_tho', N'21418', N'04', 4),
    (N'01321', N'Bảo Lạc', N'Bao Lac', N'Xã Bảo Lạc', N'Bao Lac Commune', N'bao_lac', N'21356', N'04', 4),
    (N'01324', N'Cốc Pàng', N'Coc Pang', N'Xã Cốc Pàng', N'Coc Pang Commune', N'coc_pang', N'21359', N'04', 4),
    (N'01327', N'Cô Ba', N'Co Ba', N'Xã Cô Ba', N'Co Ba Commune', N'co_ba', N'21357', N'04', 4),
    (N'01336', N'Khánh Xuân', N'Khanh Xuan', N'Xã Khánh Xuân', N'Khanh Xuan Commune', N'khanh_xuan', N'21372', N'04', 4),
    (N'01339', N'Xuân Trường', N'Xuan Truong', N'Xã Xuân Trường', N'Xuan Truong Commune', N'xuan_truong', N'21370', N'04', 4),
    (N'01351', N'Hưng Đạo', N'Hung Dao', N'Xã Hưng Đạo', N'Hung Dao Commune', N'hung_dao', N'21363', N'04', 4),
    (N'01354', N'Huy Giáp', N'Huy Giap', N'Xã Huy Giáp', N'Huy Giap Commune', N'huy_giap', N'21368', N'04', 4),
    (N'01360', N'Sơn Lộ', N'Son Lo', N'Xã Sơn Lộ', N'Son Lo Commune', N'son_lo', N'21365', N'04', 4),
    (N'01363', N'Thông Nông', N'Thong Nong', N'Xã Thông Nông', N'Thong Nong Commune', N'thong_nong', N'21225', N'04', 4),
    (N'01366', N'Cần Yên', N'Can Yen', N'Xã Cần Yên', N'Can Yen Commune', N'can_yen', N'21229', N'04', 4),
    (N'01387', N'Thanh Long', N'Thanh Long', N'Xã Thanh Long', N'Thanh Long Commune', N'thanh_long', N'21233', N'04', 4),
    (N'01392', N'Trường Hà', N'Truong Ha', N'Xã Trường Hà', N'Truong Ha Commune', N'truong_ha', N'21214', N'04', 4),
    (N'01393', N'Lũng Nặm', N'Lung Nam', N'Xã Lũng Nặm', N'Lung Nam Commune', N'lung_nam', N'21212', N'04', 4),
    (N'01414', N'Tổng Cọt', N'Tong Cot', N'Xã Tổng Cọt', N'Tong Cot Commune', N'tong_cot', N'21224', N'04', 4),
    (N'01438', N'Hà Quảng', N'Ha Quang', N'Xã Hà Quảng', N'Ha Quang Commune', N'ha_quang', N'21226', N'04', 4),
    (N'01447', N'Trà Lĩnh', N'Tra Linh', N'Xã Trà Lĩnh', N'Tra Linh Commune', N'tra_linh', N'21826', N'04', 4),
    (N'01456', N'Quang Hán', N'Quang Han', N'Xã Quang Hán', N'Quang Han Commune', N'quang_han', N'21830', N'04', 4),
    (N'01465', N'Quang Trung', N'Quang Trung', N'Xã Quang Trung', N'Quang Trung Commune', N'quang_trung', N'21828', N'04', 4),
    (N'01477', N'Trùng Khánh', N'Trung Khanh', N'Xã Trùng Khánh', N'Trung Khanh Commune', N'trung_khanh', N'21806', N'04', 4),
    (N'01489', N'Đình Phong', N'Dinh Phong', N'Xã Đình Phong', N'Dinh Phong Commune', N'dinh_phong', N'21808', N'04', 4),
    (N'01501', N'Đàm Thuỷ', N'Dam Thuy', N'Xã Đàm Thuỷ', N'Dam Thuy Commune', N'dam_thuy', N'21825', N'04', 4),
    (N'01525', N'Đoài Dương', N'Doai Duong', N'Xã Đoài Dương', N'Doai Duong Commune', N'doai_duong', N'21818', N'04', 4),
    (N'01537', N'Lý Quốc', N'Ly Quoc', N'Xã Lý Quốc', N'Ly Quoc Commune', N'ly_quoc', N'21709', N'04', 4),
    (N'01552', N'Quang Long', N'Quang Long', N'Xã Quang Long', N'Quang Long Commune', N'quang_long', N'21707', N'04', 4),
    (N'01558', N'Hạ Lang', N'Ha Lang', N'Xã Hạ Lang', N'Ha Lang Commune', N'ha_lang', N'21720', N'04', 4),
    (N'01561', N'Vinh Quý', N'Vinh Quy', N'Xã Vinh Quý', N'Vinh Quy Commune', N'vinh_quy', N'21715', N'04', 4),
    (N'01576', N'Quảng Uyên', N'Quang Uyen', N'Xã Quảng Uyên', N'Quang Uyen Commune', N'quang_uyen', N'21906', N'04', 4),
    (N'01594', N'Độc Lập', N'Doc Lap', N'Xã Độc Lập', N'Doc Lap Commune', N'doc_lap', N'21907', N'04', 4),
    (N'01618', N'Hạnh Phúc', N'Hanh Phuc', N'Xã Hạnh Phúc', N'Hanh Phuc Commune', N'hanh_phuc', N'21918', N'04', 4),
    (N'01636', N'Bế Văn Đàn', N'Be Van Dan', N'Xã Bế Văn Đàn', N'Be Van Dan Commune', N'be_van_dan', N'21926', N'04', 4),
    (N'01648', N'Phục Hoà', N'Phuc Hoa', N'Xã Phục Hoà', N'Phuc Hoa Commune', N'phuc_hoa', N'21665', N'04', 4),
    (N'01654', N'Hoà An', N'Hoa An', N'Xã Hoà An', N'Hoa An Commune', N'hoa_an', N'21177', N'04', 4),
    (N'01660', N'Nam Tuấn', N'Nam Tuan', N'Xã Nam Tuấn', N'Nam Tuan Commune', N'nam_tuan', N'21157', N'04', 4),
    (N'01699', N'Nguyễn Huệ', N'Nguyen Hue', N'Xã Nguyễn Huệ', N'Nguyen Hue Commune', N'nguyen_hue', N'21172', N'04', 4),
    (N'01708', N'Bạch Đằng', N'Bach Dang', N'Xã Bạch Đằng', N'Bach Dang Commune', N'bach_dang', N'21166', N'04', 4),
    (N'01726', N'Nguyên Bình', N'Nguyen Binh', N'Xã Nguyên Bình', N'Nguyen Binh Commune', N'nguyen_binh', N'21506', N'04', 4),
    (N'01729', N'Tĩnh Túc', N'Tinh Tuc', N'Xã Tĩnh Túc', N'Tinh Tuc Commune', N'tinh_tuc', N'21514', N'04', 4),
    (N'01738', N'Ca Thành', N'Ca Thanh', N'Xã Ca Thành', N'Ca Thanh Commune', N'ca_thanh', N'21512', N'04', 4),
    (N'01747', N'Minh Tâm', N'Minh Tam', N'Xã Minh Tâm', N'Minh Tam Commune', N'minh_tam', N'21524', N'04', 4),
    (N'01768', N'Phan Thanh', N'Phan Thanh', N'Xã Phan Thanh', N'Phan Thanh Commune', N'phan_thanh', N'21516', N'04', 4),
    (N'01774', N'Tam Kim', N'Tam Kim', N'Xã Tam Kim', N'Tam Kim Commune', N'tam_kim', N'21520', N'04', 4),
    (N'01777', N'Thành Công', N'Thanh Cong', N'Xã Thành Công', N'Thanh Cong Commune', N'thanh_cong', N'21517', N'04', 4),
    (N'01786', N'Đông Khê', N'Dong Khe', N'Xã Đông Khê', N'Dong Khe Commune', N'dong_khe', N'21606', N'04', 4),
    (N'01789', N'Canh Tân', N'Canh Tan', N'Xã Canh Tân', N'Canh Tan Commune', N'canh_tan', N'21614', N'04', 4),
    (N'01792', N'Kim Đồng', N'Kim Dong', N'Xã Kim Đồng', N'Kim Dong Commune', N'kim_dong', N'21613', N'04', 4),
    (N'01795', N'Minh Khai', N'Minh Khai', N'Xã Minh Khai', N'Minh Khai Commune', N'minh_khai', N'21615', N'04', 4),
    (N'01807', N'Thạch An', N'Thach An', N'Xã Thạch An', N'Thach An Commune', N'thach_an', N'21622', N'04', 4),
    (N'01822', N'Đức Long', N'Duc Long', N'Xã Đức Long', N'Duc Long Commune', N'duc_long', N'21608', N'04', 4),
    (N'01840', N'Đức Xuân', N'Duc Xuan', N'Phường Đức Xuân', N'Duc Xuan Ward', N'duc_xuan', N'23107', N'19', 3),
    (N'01843', N'Bắc Kạn', N'Bac Kan', N'Phường Bắc Kạn', N'Bac Kan Ward', N'bac_kan', N'23114', N'19', 3),
    (N'01849', N'Phong Quang', N'Phong Quang', N'Xã Phong Quang', N'Phong Quang Commune', N'phong_quang', N'23225', N'19', 4),
    (N'01864', N'Bằng Thành', N'Bang Thanh', N'Xã Bằng Thành', N'Bang Thanh Commune', N'bang_thanh', N'23407', N'19', 4),
    (N'01879', N'Cao Minh', N'Cao Minh', N'Xã Cao Minh', N'Cao Minh Commune', N'cao_minh', N'23416', N'19', 4),
    (N'01882', N'Nghiên Loan', N'Nghien Loan', N'Xã Nghiên Loan', N'Nghien Loan Commune', N'nghien_loan', N'23413', N'19', 4),
    (N'01894', N'Phúc Lộc', N'Phuc Loc', N'Xã Phúc Lộc', N'Phuc Loc Commune', N'phuc_loc', N'23508', N'19', 4),
    (N'01906', N'Ba Bể', N'Ba Be', N'Xã Ba Bể', N'Ba Be Commune', N'ba_be', N'23522', N'19', 4),
    (N'01912', N'Chợ Rã', N'Cho Ra', N'Xã Chợ Rã', N'Cho Ra Commune', N'cho_ra', N'23506', N'19', 4),
    (N'01921', N'Thượng Minh', N'Thuong Minh', N'Xã Thượng Minh', N'Thuong Minh Commune', N'thuong_minh', N'23523', N'19', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'01933', N'Đồng Phúc', N'Dong Phuc', N'Xã Đồng Phúc', N'Dong Phuc Commune', N'dong_phuc', N'23521', N'19', 4),
    (N'01936', N'Nà Phặc', N'Na Phac', N'Xã Nà Phặc', N'Na Phac Commune', N'na_phac', N'23312', N'19', 4),
    (N'01942', N'Bằng Vân', N'Bang Van', N'Xã Bằng Vân', N'Bang Van Commune', N'bang_van', N'23308', N'19', 4),
    (N'01954', N'Ngân Sơn', N'Ngan Son', N'Xã Ngân Sơn', N'Ngan Son Commune', N'ngan_son', N'23317', N'19', 4),
    (N'01957', N'Thượng Quan', N'Thuong Quan', N'Xã Thượng Quan', N'Thuong Quan Commune', N'thuong_quan', N'23316', N'19', 4),
    (N'01960', N'Hiệp Lực', N'Hiep Luc', N'Xã Hiệp Lực', N'Hiep Luc Commune', N'hiep_luc', N'23313', N'19', 4),
    (N'01969', N'Phủ Thông', N'Phu Thong', N'Xã Phủ Thông', N'Phu Thong Commune', N'phu_thong', N'23206', N'19', 4),
    (N'01981', N'Vĩnh Thông', N'Vinh Thong', N'Xã Vĩnh Thông', N'Vinh Thong Commune', N'vinh_thong', N'23223', N'19', 4),
    (N'02008', N'Cẩm Giàng', N'Cam Giang', N'Xã Cẩm Giàng', N'Cam Giang Commune', N'cam_giang', N'23217', N'19', 4),
    (N'02014', N'Bạch Thông', N'Bach Thong', N'Xã Bạch Thông', N'Bach Thong Commune', N'bach_thong', N'23224', N'19', 4),
    (N'02020', N'Chợ Đồn', N'Cho Don', N'Xã Chợ Đồn', N'Cho Don Commune', N'cho_don', N'23628', N'19', 4),
    (N'02026', N'Nam Cường', N'Nam Cuong', N'Xã Nam Cường', N'Nam Cuong Commune', N'nam_cuong', N'23612', N'19', 4),
    (N'02038', N'Quảng Bạch', N'Quang Bach', N'Xã Quảng Bạch', N'Quang Bach Commune', N'quang_bach', N'23615', N'19', 4),
    (N'02044', N'Yên Thịnh', N'Yen Thinh', N'Xã Yên Thịnh', N'Yen Thinh Commune', N'yen_thinh', N'23618', N'19', 4),
    (N'02071', N'Nghĩa Tá', N'Nghia Ta', N'Xã Nghĩa Tá', N'Nghia Ta Commune', N'nghia_ta', N'23620', N'19', 4),
    (N'02083', N'Yên Phong', N'Yen Phong', N'Xã Yên Phong', N'Yen Phong Commune', N'yen_phong', N'23622', N'19', 4),
    (N'02086', N'Chợ Mới', N'Cho Moi', N'Xã Chợ Mới', N'Cho Moi Commune', N'cho_moi', N'23723', N'19', 4),
    (N'02101', N'Thanh Mai', N'Thanh Mai', N'Xã Thanh Mai', N'Thanh Mai Commune', N'thanh_mai', N'23714', N'19', 4),
    (N'02104', N'Tân Kỳ', N'Tan Ky', N'Xã Tân Kỳ', N'Tan Ky Commune', N'tan_ky', N'23722', N'19', 4),
    (N'02107', N'Thanh Thịnh', N'Thanh Thinh', N'Xã Thanh Thịnh', N'Thanh Thinh Commune', N'thanh_thinh', N'23716', N'19', 4),
    (N'02116', N'Yên Bình', N'Yen Binh', N'Xã Yên Bình', N'Yen Binh Commune', N'yen_binh', N'23724', N'19', 4),
    (N'02143', N'Văn Lang', N'Van Lang', N'Xã Văn Lang', N'Van Lang Commune', N'van_lang', N'23811', N'19', 4),
    (N'02152', N'Cường Lợi', N'Cuong Loi', N'Xã Cường Lợi', N'Cuong Loi Commune', N'cuong_loi', N'23808', N'19', 4),
    (N'02155', N'Na Rì', N'Na Ri', N'Xã Na Rì', N'Na Ri Commune', N'na_ri', N'23828', N'19', 4),
    (N'02176', N'Trần Phú', N'Tran Phu', N'Xã Trần Phú', N'Tran Phu Commune', N'tran_phu', N'23821', N'19', 4),
    (N'02185', N'Côn Minh', N'Con Minh', N'Xã Côn Minh', N'Con Minh Commune', N'con_minh', N'23815', N'19', 4),
    (N'02191', N'Xuân Dương', N'Xuan Duong', N'Xã Xuân Dương', N'Xuan Duong Commune', N'xuan_duong', N'23819', N'19', 4),
    (N'02212', N'Nông Tiến', N'Nong Tien', N'Phường Nông Tiến', N'Nong Tien Ward', N'nong_tien', N'22107', N'08', 3),
    (N'02215', N'Minh Xuân', N'Minh Xuan', N'Phường Minh Xuân', N'Minh Xuan Ward', N'minh_xuan', N'22110', N'08', 3),
    (N'02221', N'Nà Hang', N'Na Hang', N'Xã Nà Hang', N'Na Hang Commune', N'na_hang', N'22418', N'08', 4),
    (N'02239', N'Thượng Nông', N'Thuong Nong', N'Xã Thượng Nông', N'Thuong Nong Commune', N'thuong_nong', N'22411', N'08', 4),
    (N'02245', N'Côn Lôn', N'Con Lon', N'Xã Côn Lôn', N'Con Lon Commune', N'con_lon', N'22414', N'08', 4),
    (N'02248', N'Yên Hoa', N'Yen Hoa', N'Xã Yên Hoa', N'Yen Hoa Commune', N'yen_hoa', N'22410', N'08', 4),
    (N'02260', N'Hồng Thái', N'Hong Thai', N'Xã Hồng Thái', N'Hong Thai Commune', N'hong_thai', N'22409', N'08', 4),
    (N'02266', N'Lâm Bình', N'Lam Binh', N'Xã Lâm Bình', N'Lam Binh Commune', N'lam_binh', N'22514', N'08', 4),
    (N'02269', N'Thượng Lâm', N'Thuong Lam', N'Xã Thượng Lâm', N'Thuong Lam Commune', N'thuong_lam', N'22507', N'08', 4),
    (N'02287', N'Chiêm Hoá', N'Chiem Hoa', N'Xã Chiêm Hoá', N'Chiem Hoa Commune', N'chiem_hoa', N'22332', N'08', 4),
    (N'02296', N'Bình An', N'Binh An', N'Xã Bình An', N'Binh An Commune', N'binh_an', N'22511', N'08', 4),
    (N'02302', N'Minh Quang', N'Minh Quang', N'Xã Minh Quang', N'Minh Quang Commune', N'minh_quang', N'22515', N'08', 4),
    (N'02305', N'Trung Hà', N'Trung Ha', N'Xã Trung Hà', N'Trung Ha Commune', N'trung_ha', N'22314', N'08', 4),
    (N'02308', N'Tân Mỹ', N'Tan My', N'Xã Tân Mỹ', N'Tan My Commune', N'tan_my', N'22316', N'08', 4),
    (N'02317', N'Yên Lập', N'Yen Lap', N'Xã Yên Lập', N'Yen Lap Commune', N'yen_lap', N'22310', N'08', 4),
    (N'02320', N'Tân An', N'Tan An', N'Xã Tân An', N'Tan An Commune', N'tan_an', N'22317', N'08', 4),
    (N'02332', N'Kiên Đài', N'Kien Dai', N'Xã Kiên Đài', N'Kien Dai Commune', N'kien_dai', N'22331', N'08', 4),
    (N'02350', N'Kim Bình', N'Kim Binh', N'Xã Kim Bình', N'Kim Binh Commune', N'kim_binh', N'22328', N'08', 4),
    (N'02353', N'Hoà An', N'Hoa An', N'Xã Hoà An', N'Hoa An Commune', N'hoa_an', N'22323', N'08', 4),
    (N'02359', N'Tri Phú', N'Tri Phu', N'Xã Tri Phú', N'Tri Phu Commune', N'tri_phu', N'22329', N'08', 4),
    (N'02365', N'Yên Nguyên', N'Yen Nguyen', N'Xã Yên Nguyên', N'Yen Nguyen Commune', N'yen_nguyen', N'22322', N'08', 4),
    (N'02374', N'Hàm Yên', N'Ham Yen', N'Xã Hàm Yên', N'Ham Yen Commune', N'ham_yen', N'22624', N'08', 4),
    (N'02380', N'Bạch Xa', N'Bach Xa', N'Xã Bạch Xa', N'Bach Xa Commune', N'bach_xa', N'22613', N'08', 4),
    (N'02392', N'Phù Lưu', N'Phu Luu', N'Xã Phù Lưu', N'Phu Luu Commune', N'phu_luu', N'22609', N'08', 4),
    (N'02398', N'Yên Phú', N'Yen Phu', N'Xã Yên Phú', N'Yen Phu Commune', N'yen_phu', N'22615', N'08', 4),
    (N'02404', N'Bình Xa', N'Binh Xa', N'Xã Bình Xa', N'Binh Xa Commune', N'binh_xa', N'22623', N'08', 4),
    (N'02407', N'Thái Sơn', N'Thai Son', N'Xã Thái Sơn', N'Thai Son Commune', N'thai_son', N'22622', N'08', 4),
    (N'02419', N'Thái Hoà', N'Thai Hoa', N'Xã Thái Hoà', N'Thai Hoa Commune', N'thai_hoa', N'22621', N'08', 4),
    (N'02425', N'Hùng Đức', N'Hung Duc', N'Xã Hùng Đức', N'Hung Duc Commune', N'hung_duc', N'22619', N'08', 4),
    (N'02434', N'Lực Hành', N'Luc Hanh', N'Xã Lực Hành', N'Luc Hanh Commune', N'luc_hanh', N'22213', N'08', 4),
    (N'02437', N'Kiến Thiết', N'Kien Thiet', N'Xã Kiến Thiết', N'Kien Thiet Commune', N'kien_thiet', N'22209', N'08', 4),
    (N'02449', N'Xuân Vân', N'Xuan Van', N'Xã Xuân Vân', N'Xuan Van Commune', N'xuan_van', N'22211', N'08', 4),
    (N'02455', N'Hùng Lợi', N'Hung Loi', N'Xã Hùng Lợi', N'Hung Loi Commune', N'hung_loi', N'22235', N'08', 4),
    (N'02458', N'Trung Sơn', N'Trung Son', N'Xã Trung Sơn', N'Trung Son Commune', N'trung_son', N'22234', N'08', 4),
    (N'02470', N'Tân Long', N'Tan Long', N'Xã Tân Long', N'Tan Long Commune', N'tan_long', N'22207', N'08', 4),
    (N'02473', N'Yên Sơn', N'Yen Son', N'Xã Yên Sơn', N'Yen Son Commune', N'yen_son', N'22206', N'08', 4),
    (N'02494', N'Thái Bình', N'Thai Binh', N'Xã Thái Bình', N'Thai Binh Commune', N'thai_binh', N'22229', N'08', 4),
    (N'02509', N'Mỹ Lâm', N'My Lam', N'Phường Mỹ Lâm', N'My Lam Ward', N'my_lam', N'22119', N'08', 3),
    (N'02512', N'An Tường', N'An Tuong', N'Phường An Tường', N'An Tuong Ward', N'an_tuong', N'22106', N'08', 3),
    (N'02524', N'Bình Thuận', N'Binh Thuan', N'Phường Bình Thuận', N'Binh Thuan Ward', N'binh_thuan', N'22120', N'08', 3),
    (N'02530', N'Nhữ Khê', N'Nhu Khe', N'Xã Nhữ Khê', N'Nhu Khe Commune', N'nhu_khe', N'22222', N'08', 4),
    (N'02536', N'Sơn Dương', N'Son Duong', N'Xã Sơn Dương', N'Son Duong Commune', N'son_duong', N'22706', N'08', 4),
    (N'02545', N'Tân Trào', N'Tan Trao', N'Xã Tân Trào', N'Tan Trao Commune', N'tan_trao', N'22709', N'08', 4),
    (N'02548', N'Bình Ca', N'Binh Ca', N'Xã Bình Ca', N'Binh Ca Commune', N'binh_ca', N'22739', N'08', 4),
    (N'02554', N'Minh Thanh', N'Minh Thanh', N'Xã Minh Thanh', N'Minh Thanh Commune', N'minh_thanh', N'22711', N'08', 4),
    (N'02572', N'Đông Thọ', N'Dong Tho', N'Xã Đông Thọ', N'Dong Tho Commune', N'dong_tho', N'22717', N'08', 4),
    (N'02578', N'Tân Thanh', N'Tan Thanh', N'Xã Tân Thanh', N'Tan Thanh Commune', N'tan_thanh', N'22729', N'08', 4),
    (N'02608', N'Hồng Sơn', N'Hong Son', N'Xã Hồng Sơn', N'Hong Son Commune', N'hong_son', N'22719', N'08', 4),
    (N'02611', N'Phú Lương', N'Phu Luong', N'Xã Phú Lương', N'Phu Luong Commune', N'phu_luong', N'22731', N'08', 4),
    (N'02620', N'Sơn Thuỷ', N'Son Thuy', N'Xã Sơn Thuỷ', N'Son Thuy Commune', N'son_thuy', N'22740', N'08', 4),
    (N'02623', N'Trường Sinh', N'Truong Sinh', N'Xã Trường Sinh', N'Truong Sinh Commune', N'truong_sinh', N'22721', N'08', 4),
    (N'02647', N'Lào Cai', N'Lao Cai', N'Phường Lào Cai', N'Lao Cai Ward', N'lao_cai', N'31109', N'15', 3),
    (N'02671', N'Cam Đường', N'Cam Duong', N'Phường Cam Đường', N'Cam Duong Ward', N'cam_duong', N'31116', N'15', 3),
    (N'02680', N'Hợp Thành', N'Hop Thanh', N'Xã Hợp Thành', N'Hop Thanh Commune', N'hop_thanh', N'31115', N'15', 4),
    (N'02683', N'Bát Xát', N'Bat Xat', N'Xã Bát Xát', N'Bat Xat Commune', N'bat_xat', N'31606', N'15', 4),
    (N'02686', N'A Mú Sung', N'A Mu Sung', N'Xã A Mú Sung', N'A Mu Sung Commune', N'a_mu_sung', N'31612', N'15', 4),
    (N'02695', N'Trịnh Tường', N'Trinh Tuong', N'Xã Trịnh Tường', N'Trinh Tuong Commune', N'trinh_tuong', N'31610', N'15', 4),
    (N'02701', N'Y Tý', N'Y Ty', N'Xã Y Tý', N'Y Ty Commune', N'y_ty', N'31615', N'15', 4),
    (N'02707', N'Dền Sáng', N'Den Sang', N'Xã Dền Sáng', N'Den Sang Commune', N'den_sang', N'31616', N'15', 4),
    (N'02725', N'Bản Xèo', N'Ban Xeo', N'Xã Bản Xèo', N'Ban Xeo Commune', N'ban_xeo', N'31622', N'15', 4),
    (N'02728', N'Mường Hum', N'Muong Hum', N'Xã Mường Hum', N'Muong Hum Commune', N'muong_hum', N'31619', N'15', 4),
    (N'02746', N'Cốc San', N'Coc San', N'Xã Cốc San', N'Coc San Commune', N'coc_san', N'31123', N'15', 4),
    (N'02752', N'Pha Long', N'Pha Long', N'Xã Pha Long', N'Pha Long Commune', N'pha_long', N'31509', N'15', 4),
    (N'02761', N'Mường Khương', N'Muong Khuong', N'Xã Mường Khương', N'Muong Khuong Commune', N'muong_khuong', N'31506', N'15', 4),
    (N'02782', N'Cao Sơn', N'Cao Son', N'Xã Cao Sơn', N'Cao Son Commune', N'cao_son', N'31517', N'15', 4),
    (N'02788', N'Bản Lầu', N'Ban Lau', N'Xã Bản Lầu', N'Ban Lau Commune', N'ban_lau', N'31513', N'15', 4),
    (N'02809', N'Si Ma Cai', N'Si Ma Cai', N'Xã Si Ma Cai', N'Si Ma Cai Commune', N'si_ma_cai', N'31406', N'15', 4),
    (N'02824', N'Sín Chéng', N'Sin Cheng', N'Xã Sín Chéng', N'Sin Cheng Commune', N'sin_cheng', N'31410', N'15', 4),
    (N'02839', N'Bắc Hà', N'Bac Ha', N'Xã Bắc Hà', N'Bac Ha Commune', N'bac_ha', N'31306', N'15', 4),
    (N'02842', N'Tả Củ Tỷ', N'Ta Cu Ty', N'Xã Tả Củ Tỷ', N'Ta Cu Ty Commune', N'ta_cu_ty', N'31309', N'15', 4),
    (N'02848', N'Lùng Phình', N'Lung Phinh', N'Xã Lùng Phình', N'Lung Phinh Commune', N'lung_phinh', N'31312', N'15', 4),
    (N'02869', N'Bản Liền', N'Ban Lien', N'Xã Bản Liền', N'Ban Lien Commune', N'ban_lien', N'31326', N'15', 4),
    (N'02890', N'Bảo Nhai', N'Bao Nhai', N'Xã Bảo Nhai', N'Bao Nhai Commune', N'bao_nhai', N'31321', N'15', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'02896', N'Cốc Lầu', N'Coc Lau', N'Xã Cốc Lầu', N'Coc Lau Commune', N'coc_lau', N'31322', N'15', 4),
    (N'02902', N'Phong Hải', N'Phong Hai', N'Xã Phong Hải', N'Phong Hai Commune', N'phong_hai', N'31222', N'15', 4),
    (N'02905', N'Bảo Thắng', N'Bao Thang', N'Xã Bảo Thắng', N'Bao Thang Commune', N'bao_thang', N'31221', N'15', 4),
    (N'02908', N'Tằng Loỏng', N'Tang Loong', N'Xã Tằng Loỏng', N'Tang Loong Commune', N'tang_loong', N'31216', N'15', 4),
    (N'02923', N'Gia Phú', N'Gia Phu', N'Xã Gia Phú', N'Gia Phu Commune', N'gia_phu', N'31213', N'15', 4),
    (N'02926', N'Xuân Quang', N'Xuan Quang', N'Xã Xuân Quang', N'Xuan Quang Commune', N'xuan_quang', N'31207', N'15', 4),
    (N'02947', N'Bảo Yên', N'Bao Yen', N'Xã Bảo Yên', N'Bao Yen Commune', N'bao_yen', N'31924', N'15', 4),
    (N'02953', N'Nghĩa Đô', N'Nghia Do', N'Xã Nghĩa Đô', N'Nghia Do Commune', N'nghia_do', N'31910', N'15', 4),
    (N'02962', N'Xuân Hoà', N'Xuan Hoa', N'Xã Xuân Hoà', N'Xuan Hoa Commune', N'xuan_hoa', N'31908', N'15', 4),
    (N'02968', N'Thượng Hà', N'Thuong Ha', N'Xã Thượng Hà', N'Thuong Ha Commune', N'thuong_ha', N'31913', N'15', 4),
    (N'02989', N'Bảo Hà', N'Bao Ha', N'Xã Bảo Hà', N'Bao Ha Commune', N'bao_ha', N'31918', N'15', 4),
    (N'02998', N'Phúc Khánh', N'Phuc Khanh', N'Xã Phúc Khánh', N'Phuc Khanh Commune', N'phuc_khanh', N'31921', N'15', 4),
    (N'03004', N'Ngũ Chỉ Sơn', N'Ngu Chi Son', N'Xã Ngũ Chỉ Sơn', N'Ngu Chi Son Commune', N'ngu_chi_son', N'31710', N'15', 4),
    (N'03006', N'Sa Pa', N'Sa Pa', N'Phường Sa Pa', N'Sa Pa Ward', N'sa_pa', N'31706', N'15', 3),
    (N'03013', N'Tả Phìn', N'Ta Phin', N'Xã Tả Phìn', N'Ta Phin Commune', N'ta_phin', N'31709', N'15', 4),
    (N'03037', N'Tả Van', N'Ta Van', N'Xã Tả Van', N'Ta Van Commune', N'ta_van', N'31714', N'15', 4),
    (N'03043', N'Mường Bo', N'Muong Bo', N'Xã Mường Bo', N'Muong Bo Commune', N'muong_bo', N'31718', N'15', 4),
    (N'03046', N'Bản Hồ', N'Ban Ho', N'Xã Bản Hồ', N'Ban Ho Commune', N'ban_ho', N'31715', N'15', 4),
    (N'03061', N'Võ Lao', N'Vo Lao', N'Xã Võ Lao', N'Vo Lao Commune', N'vo_lao', N'31810', N'15', 4),
    (N'03076', N'Nậm Chày', N'Nam Chay', N'Xã Nậm Chày', N'Nam Chay Commune', N'nam_chay', N'31815', N'15', 4),
    (N'03082', N'Văn Bàn', N'Van Ban', N'Xã Văn Bàn', N'Van Ban Commune', N'van_ban', N'31829', N'15', 4),
    (N'03085', N'Nậm Xé', N'Nam Xe', N'Xã Nậm Xé', N'Nam Xe Commune', N'nam_xe', N'31816', N'15', 4),
    (N'03091', N'Chiềng Ken', N'Chieng Ken', N'Xã Chiềng Ken', N'Chieng Ken Commune', N'chieng_ken', N'31827', N'15', 4),
    (N'03103', N'Khánh Yên', N'Khanh Yen', N'Xã Khánh Yên', N'Khanh Yen Commune', N'khanh_yen', N'31830', N'15', 4),
    (N'03106', N'Dương Quỳ', N'Duong Quy', N'Xã Dương Quỳ', N'Duong Quy Commune', N'duong_quy', N'31820', N'15', 4),
    (N'03121', N'Minh Lương', N'Minh Luong', N'Xã Minh Lương', N'Minh Luong Commune', N'minh_luong', N'31817', N'15', 4),
    (N'03127', N'Điện Biên Phủ', N'Dien Bien Phu', N'Phường Điện Biên Phủ', N'Dien Bien Phu Ward', N'dien_bien_phu', N'32120', N'11', 3),
    (N'03151', N'Mường Lay', N'Muong Lay', N'Phường Mường Lay', N'Muong Lay Ward', N'muong_lay', N'32709', N'11', 3),
    (N'03158', N'Sín Thầu', N'Sin Thau', N'Xã Sín Thầu', N'Sin Thau Commune', N'sin_thau', N'32911', N'11', 4),
    (N'03160', N'Mường Nhé', N'Muong Nhe', N'Xã Mường Nhé', N'Muong Nhe Commune', N'muong_nhe', N'32906', N'11', 4),
    (N'03162', N'Nậm Kè', N'Nam Ke', N'Xã Nậm Kè', N'Nam Ke Commune', N'nam_ke', N'32912', N'11', 4),
    (N'03163', N'Mường Toong', N'Muong Toong', N'Xã Mường Toong', N'Muong Toong Commune', N'muong_toong', N'32916', N'11', 4),
    (N'03164', N'Quảng Lâm', N'Quang Lam', N'Xã Quảng Lâm', N'Quang Lam Commune', N'quang_lam', N'32913', N'11', 4),
    (N'03166', N'Mường Chà', N'Muong Cha', N'Xã Mường Chà', N'Muong Cha Commune', N'muong_cha', N'32821', N'11', 4),
    (N'03169', N'Nà Hỳ', N'Na Hy', N'Xã Nà Hỳ', N'Na Hy Commune', N'na_hy', N'32806', N'11', 4),
    (N'03172', N'Na Sang', N'Na Sang', N'Xã Na Sang', N'Na Sang Commune', N'na_sang', N'32766', N'11', 4),
    (N'03175', N'Chà Tở', N'Cha To', N'Xã Chà Tở', N'Cha To Commune', N'cha_to', N'32810', N'11', 4),
    (N'03176', N'Nà Bủng', N'Na Bung', N'Xã Nà Bủng', N'Na Bung Commune', N'na_bung', N'32819', N'11', 4),
    (N'03181', N'Mường Tùng', N'Muong Tung', N'Xã Mường Tùng', N'Muong Tung Commune', N'muong_tung', N'32763', N'11', 4),
    (N'03193', N'Pa Ham', N'Pa Ham', N'Xã Pa Ham', N'Pa Ham Commune', N'pa_ham', N'32759', N'11', 4),
    (N'03194', N'Nậm Nèn', N'Nam Nen', N'Xã Nậm Nèn', N'Nam Nen Commune', N'nam_nen', N'32758', N'11', 4),
    (N'03199', N'Si Pa Phìn', N'Si Pa Phin', N'Xã Si Pa Phìn', N'Si Pa Phin Commune', N'si_pa_phin', N'32807', N'11', 4),
    (N'03202', N'Mường Pồn', N'Muong Pon', N'Xã Mường Pồn', N'Muong Pon Commune', N'muong_pon', N'32214', N'11', 4),
    (N'03203', N'Na Son', N'Na Son', N'Xã Na Son', N'Na Son Commune', N'na_son', N'32310', N'11', 4),
    (N'03208', N'Xa Dung', N'Xa Dung', N'Xã Xa Dung', N'Xa Dung Commune', N'xa_dung', N'32309', N'11', 4),
    (N'03214', N'Mường Luân', N'Muong Luan', N'Xã Mường Luân', N'Muong Luan Commune', N'muong_luan', N'32319', N'11', 4),
    (N'03217', N'Tủa Chùa', N'Tua Chua', N'Xã Tủa Chùa', N'Tua Chua Commune', N'tua_chua', N'32606', N'11', 4),
    (N'03220', N'Tủa Thàng', N'Tua Thang', N'Xã Tủa Thàng', N'Tua Thang Commune', N'tua_thang', N'32610', N'11', 4),
    (N'03226', N'Sín Chải', N'Sin Chai', N'Xã Sín Chải', N'Sin Chai Commune', N'sin_chai', N'32612', N'11', 4),
    (N'03241', N'Sính Phình', N'Sinh Phinh', N'Xã Sính Phình', N'Sinh Phinh Commune', N'sinh_phinh', N'32617', N'11', 4),
    (N'03244', N'Sáng Nhè', N'Sang Nhe', N'Xã Sáng Nhè', N'Sang Nhe Commune', N'sang_nhe', N'32618', N'11', 4),
    (N'03253', N'Tuần Giáo', N'Tuan Giao', N'Xã Tuần Giáo', N'Tuan Giao Commune', N'tuan_giao', N'32506', N'11', 4),
    (N'03256', N'Mường Ảng', N'Muong Ang', N'Xã Mường Ảng', N'Muong Ang Commune', N'muong_ang', N'32406', N'11', 4),
    (N'03260', N'Pú Nhung', N'Pu Nhung', N'Xã Pú Nhung', N'Pu Nhung Commune', N'pu_nhung', N'32513', N'11', 4),
    (N'03268', N'Mường Mùn', N'Muong Mun', N'Xã Mường Mùn', N'Muong Mun Commune', N'muong_mun', N'32516', N'11', 4),
    (N'03283', N'Chiềng Sinh', N'Chieng Sinh', N'Xã Chiềng Sinh', N'Chieng Sinh Commune', N'chieng_sinh', N'32521', N'11', 4),
    (N'03295', N'Quài Tở', N'Quai To', N'Xã Quài Tở', N'Quai To Commune', N'quai_to', N'32524', N'11', 4),
    (N'03301', N'Búng Lao', N'Bung Lao', N'Xã Búng Lao', N'Bung Lao Commune', N'bung_lao', N'32415', N'11', 4),
    (N'03313', N'Mường Lạn', N'Muong Lan', N'Xã Mường Lạn', N'Muong Lan Commune', N'muong_lan', N'32413', N'11', 4),
    (N'03316', N'Nà Tấu', N'Na Tau', N'Xã Nà Tấu', N'Na Tau Commune', N'na_tau', N'32118', N'11', 4),
    (N'03325', N'Mường Phăng', N'Muong Phang', N'Xã Mường Phăng', N'Muong Phang Commune', N'muong_phang', N'32116', N'11', 4),
    (N'03328', N'Thanh Nưa', N'Thanh Nua', N'Xã Thanh Nưa', N'Thanh Nua Commune', N'thanh_nua', N'32216', N'11', 4),
    (N'03334', N'Mường Thanh', N'Muong Thanh', N'Phường Mường Thanh', N'Muong Thanh Ward', N'muong_thanh', N'32119', N'11', 3),
    (N'03349', N'Thanh Yên', N'Thanh Yen', N'Xã Thanh Yên', N'Thanh Yen Commune', N'thanh_yen', N'32220', N'11', 4),
    (N'03352', N'Thanh An', N'Thanh An', N'Xã Thanh An', N'Thanh An Commune', N'thanh_an', N'32208', N'11', 4),
    (N'03356', N'Sam Mứn', N'Sam Mun', N'Xã Sam Mứn', N'Sam Mun Commune', N'sam_mun', N'32231', N'11', 4),
    (N'03358', N'Núa Ngam', N'Nua Ngam', N'Xã Núa Ngam', N'Nua Ngam Commune', N'nua_ngam', N'32226', N'11', 4),
    (N'03368', N'Mường Nhà', N'Muong Nha', N'Xã Mường Nhà', N'Muong Nha Commune', N'muong_nha', N'32228', N'11', 4),
    (N'03370', N'Pu Nhi', N'Pu Nhi', N'Xã Pu Nhi', N'Pu Nhi Commune', N'pu_nhi', N'32311', N'11', 4),
    (N'03382', N'Phình Giàng', N'Phinh Giang', N'Xã Phình Giàng', N'Phinh Giang Commune', N'phinh_giang', N'32314', N'11', 4),
    (N'03385', N'Tìa Dình', N'Tia Dinh', N'Xã Tìa Dình', N'Tia Dinh Commune', N'tia_dinh', N'32316', N'11', 4),
    (N'03388', N'Đoàn Kết', N'Doan Ket', N'Phường Đoàn Kết', N'Doan Ket Ward', N'doan_ket', N'30109', N'12', 3),
    (N'03390', N'Bình Lư', N'Binh Lu', N'Xã Bình Lư', N'Binh Lu Commune', N'binh_lu', N'30207', N'12', 4),
    (N'03394', N'Sin Suối Hồ', N'Sin Suoi Ho', N'Xã Sin Suối Hồ', N'Sin Suoi Ho Commune', N'sin_suoi_ho', N'30323', N'12', 4),
    (N'03405', N'Tả Lèng', N'Ta Leng', N'Xã Tả Lèng', N'Ta Leng Commune', N'ta_leng', N'30211', N'12', 4),
    (N'03408', N'Tân Phong', N'Tan Phong', N'Phường Tân Phong', N'Tan Phong Ward', N'tan_phong', N'30110', N'12', 3),
    (N'03424', N'Bản Bo', N'Ban Bo', N'Xã Bản Bo', N'Ban Bo Commune', N'ban_bo', N'30219', N'12', 4),
    (N'03430', N'Khun Há', N'Khun Ha', N'Xã Khun Há', N'Khun Ha Commune', N'khun_ha', N'30217', N'12', 4),
    (N'03433', N'Bum Tở', N'Bum To', N'Xã Bum Tở', N'Bum To Commune', N'bum_to', N'30416', N'12', 4),
    (N'03434', N'Nậm Hàng', N'Nam Hang', N'Xã Nậm Hàng', N'Nam Hang Commune', N'nam_hang', N'30507', N'12', 4),
    (N'03439', N'Thu Lũm', N'Thu Lum', N'Xã Thu Lũm', N'Thu Lum Commune', N'thu_lum', N'30411', N'12', 4),
    (N'03442', N'Pa Ủ', N'Pa U', N'Xã Pa Ủ', N'Pa U Commune', N'pa_u', N'30409', N'12', 4),
    (N'03445', N'Mường Tè', N'Muong Te', N'Xã Mường Tè', N'Muong Te Commune', N'muong_te', N'30414', N'12', 4),
    (N'03451', N'Mù Cả', N'Mu Ca', N'Xã Mù Cả', N'Mu Ca Commune', N'mu_ca', N'30413', N'12', 4),
    (N'03460', N'Hua Bum', N'Hua Bum', N'Xã Hua Bum', N'Hua Bum Commune', N'hua_bum', N'30512', N'12', 4),
    (N'03463', N'Tà Tổng', N'Ta Tong', N'Xã Tà Tổng', N'Ta Tong Commune', N'ta_tong', N'30417', N'12', 4),
    (N'03466', N'Bum Nưa', N'Bum Nua', N'Xã Bum Nưa', N'Bum Nua Commune', N'bum_nua', N'30407', N'12', 4),
    (N'03472', N'Mường Mô', N'Muong Mo', N'Xã Mường Mô', N'Muong Mo Commune', N'muong_mo', N'30513', N'12', 4),
    (N'03478', N'Sìn Hồ', N'Sin Ho', N'Xã Sìn Hồ', N'Sin Ho Commune', N'sin_ho', N'30606', N'12', 4),
    (N'03487', N'Lê Lợi', N'Le Loi', N'Xã Lê Lợi', N'Le Loi Commune', N'le_loi', N'30516', N'12', 4),
    (N'03503', N'Pa Tần', N'Pa Tan', N'Xã Pa Tần', N'Pa Tan Commune', N'pa_tan', N'30610', N'12', 4),
    (N'03508', N'Hồng Thu', N'Hong Thu', N'Xã Hồng Thu', N'Hong Thu Commune', N'hong_thu', N'30611', N'12', 4),
    (N'03517', N'Nậm Tăm', N'Nam Tam', N'Xã Nậm Tăm', N'Nam Tam Commune', N'nam_tam', N'30626', N'12', 4),
    (N'03529', N'Tủa Sín Chải', N'Tua Sin Chai', N'Xã Tủa Sín Chải', N'Tua Sin Chai Commune', N'tua_sin_chai', N'30617', N'12', 4),
    (N'03532', N'Pu Sam Cáp', N'Pu Sam Cap', N'Xã Pu Sam Cáp', N'Pu Sam Cap Commune', N'pu_sam_cap', N'30624', N'12', 4),
    (N'03538', N'Nậm Mạ', N'Nam Ma', N'Xã Nậm Mạ', N'Nam Ma Commune', N'nam_ma', N'30618', N'12', 4),
    (N'03544', N'Nậm Cuổi', N'Nam Cuoi', N'Xã Nậm Cuổi', N'Nam Cuoi Commune', N'nam_cuoi', N'30622', N'12', 4),
    (N'03549', N'Phong Thổ', N'Phong Tho', N'Xã Phong Thổ', N'Phong Tho Commune', N'phong_tho', N'30306', N'12', 4),
    (N'03562', N'Sì Lở Lầu', N'Si Lo Lau', N'Xã Sì Lở Lầu', N'Si Lo Lau Commune', N'si_lo_lau', N'30313', N'12', 4),
    (N'03571', N'Dào San', N'Dao San', N'Xã Dào San', N'Dao San Commune', N'dao_san', N'30309', N'12', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'03583', N'Khổng Lào', N'Khong Lao', N'Xã Khổng Lào', N'Khong Lao Commune', N'khong_lao', N'30307', N'12', 4),
    (N'03595', N'Than Uyên', N'Than Uyen', N'Xã Than Uyên', N'Than Uyen Commune', N'than_uyen', N'30806', N'12', 4),
    (N'03598', N'Tân Uyên', N'Tan Uyen', N'Xã Tân Uyên', N'Tan Uyen Commune', N'tan_uyen', N'30706', N'12', 4),
    (N'03601', N'Mường Khoa', N'Muong Khoa', N'Xã Mường Khoa', N'Muong Khoa Commune', N'muong_khoa', N'30708', N'12', 4),
    (N'03613', N'Nậm Sỏ', N'Nam So', N'Xã Nậm Sỏ', N'Nam So Commune', N'nam_so', N'30711', N'12', 4),
    (N'03616', N'Pắc Ta', N'Pac Ta', N'Xã Pắc Ta', N'Pac Ta Commune', N'pac_ta', N'30713', N'12', 4),
    (N'03618', N'Mường Than', N'Muong Than', N'Xã Mường Than', N'Muong Than Commune', N'muong_than', N'30818', N'12', 4),
    (N'03637', N'Mường Kim', N'Muong Kim', N'Xã Mường Kim', N'Muong Kim Commune', N'muong_kim', N'30816', N'12', 4),
    (N'03640', N'Khoen On', N'Khoen On', N'Xã Khoen On', N'Khoen On Commune', N'khoen_on', N'30814', N'12', 4),
    (N'03646', N'Tô Hiệu', N'To Hieu', N'Phường Tô Hiệu', N'To Hieu Ward', N'to_hieu', N'34112', N'14', 3),
    (N'03664', N'Chiềng An', N'Chieng An', N'Phường Chiềng An', N'Chieng An Ward', N'chieng_an', N'34107', N'14', 3),
    (N'03670', N'Chiềng Cơi', N'Chieng Coi', N'Phường Chiềng Cơi', N'Chieng Coi Ward', N'chieng_coi', N'34111', N'14', 3),
    (N'03679', N'Chiềng Sinh', N'Chieng Sinh', N'Phường Chiềng Sinh', N'Chieng Sinh Ward', N'chieng_sinh', N'34116', N'14', 3),
    (N'03688', N'Mường Chiên', N'Muong Chien', N'Xã Mường Chiên', N'Muong Chien Commune', N'muong_chien', N'34256', N'14', 4),
    (N'03694', N'Mường Giôn', N'Muong Gion', N'Xã Mường Giôn', N'Muong Gion Commune', N'muong_gion', N'34266', N'14', 4),
    (N'03703', N'Quỳnh Nhai', N'Quynh Nhai', N'Xã Quỳnh Nhai', N'Quynh Nhai Commune', N'quynh_nhai', N'34267', N'14', 4),
    (N'03712', N'Mường Sại', N'Muong Sai', N'Xã Mường Sại', N'Muong Sai Commune', N'muong_sai', N'34264', N'14', 4),
    (N'03721', N'Thuận Châu', N'Thuan Chau', N'Xã Thuận Châu', N'Thuan Chau Commune', N'thuan_chau', N'34306', N'14', 4),
    (N'03724', N'Bình Thuận', N'Binh Thuan', N'Xã Bình Thuận', N'Binh Thuan Commune', N'binh_thuan', N'34335', N'14', 4),
    (N'03727', N'Mường É', N'Muong E', N'Xã Mường É', N'Muong E Commune', N'muong_e', N'34318', N'14', 4),
    (N'03754', N'Chiềng La', N'Chieng La', N'Xã Chiềng La', N'Chieng La Commune', N'chieng_la', N'34307', N'14', 4),
    (N'03757', N'Mường Khiêng', N'Muong Khieng', N'Xã Mường Khiêng', N'Muong Khieng Commune', N'muong_khieng', N'34311', N'14', 4),
    (N'03760', N'Mường Bám', N'Muong Bam', N'Xã Mường Bám', N'Muong Bam Commune', N'muong_bam', N'34324', N'14', 4),
    (N'03763', N'Long Hẹ', N'Long He', N'Xã Long Hẹ', N'Long He Commune', N'long_he', N'34322', N'14', 4),
    (N'03781', N'Co Mạ', N'Co Ma', N'Xã Co Mạ', N'Co Ma Commune', N'co_ma', N'34325', N'14', 4),
    (N'03784', N'Nậm Lầu', N'Nam Lau', N'Xã Nậm Lầu', N'Nam Lau Commune', N'nam_lau', N'34332', N'14', 4),
    (N'03799', N'Muổi Nọi', N'Muoi Noi', N'Xã Muổi Nọi', N'Muoi Noi Commune', N'muoi_noi', N'34334', N'14', 4),
    (N'03808', N'Mường La', N'Muong La', N'Xã Mường La', N'Muong La Commune', N'muong_la', N'34222', N'14', 4),
    (N'03814', N'Chiềng Lao', N'Chieng Lao', N'Xã Chiềng Lao', N'Chieng Lao Commune', N'chieng_lao', N'34210', N'14', 4),
    (N'03820', N'Ngọc Chiến', N'Ngoc Chien', N'Xã Ngọc Chiến', N'Ngoc Chien Commune', N'ngoc_chien', N'34208', N'14', 4),
    (N'03847', N'Mường Bú', N'Muong Bu', N'Xã Mường Bú', N'Muong Bu Commune', N'muong_bu', N'34216', N'14', 4),
    (N'03850', N'Chiềng Hoa', N'Chieng Hoa', N'Xã Chiềng Hoa', N'Chieng Hoa Commune', N'chieng_hoa', N'34218', N'14', 4),
    (N'03856', N'Bắc Yên', N'Bac Yen', N'Xã Bắc Yên', N'Bac Yen Commune', N'bac_yen', N'34606', N'14', 4),
    (N'03862', N'Xím Vàng', N'Xim Vang', N'Xã Xím Vàng', N'Xim Vang Commune', N'xim_vang', N'34609', N'14', 4),
    (N'03868', N'Tà Xùa', N'Ta Xua', N'Xã Tà Xùa', N'Ta Xua Commune', N'ta_xua', N'34607', N'14', 4),
    (N'03871', N'Pắc Ngà', N'Pac Nga', N'Xã Pắc Ngà', N'Pac Nga Commune', N'pac_nga', N'34611', N'14', 4),
    (N'03880', N'Tạ Khoa', N'Ta Khoa', N'Xã Tạ Khoa', N'Ta Khoa Commune', N'ta_khoa', N'34616', N'14', 4),
    (N'03892', N'Chiềng Sại', N'Chieng Sai', N'Xã Chiềng Sại', N'Chieng Sai Commune', N'chieng_sai', N'34618', N'14', 4),
    (N'03901', N'Suối Tọ', N'Suoi To', N'Xã Suối Tọ', N'Suoi To Commune', N'suoi_to', N'34910', N'14', 4),
    (N'03907', N'Mường Cơi', N'Muong Coi', N'Xã Mường Cơi', N'Muong Coi Commune', N'muong_coi', N'34908', N'14', 4),
    (N'03910', N'Phù Yên', N'Phu Yen', N'Xã Phù Yên', N'Phu Yen Commune', N'phu_yen', N'34933', N'14', 4),
    (N'03922', N'Gia Phù', N'Gia Phu', N'Xã Gia Phù', N'Gia Phu Commune', N'gia_phu', N'34916', N'14', 4),
    (N'03943', N'Mường Bang', N'Muong Bang', N'Xã Mường Bang', N'Muong Bang Commune', N'muong_bang', N'34932', N'14', 4),
    (N'03958', N'Tường Hạ', N'Tuong Ha', N'Xã Tường Hạ', N'Tuong Ha Commune', N'tuong_ha', N'34923', N'14', 4),
    (N'03961', N'Kim Bon', N'Kim Bon', N'Xã Kim Bon', N'Kim Bon Commune', N'kim_bon', N'34921', N'14', 4),
    (N'03970', N'Tân Phong', N'Tan Phong', N'Xã Tân Phong', N'Tan Phong Commune', N'tan_phong', N'34930', N'14', 4),
    (N'03979', N'Mộc Sơn', N'Moc Son', N'Phường Mộc Sơn', N'Moc Son Ward', N'moc_son', N'34721', N'14', 3),
    (N'03980', N'Mộc Châu', N'Moc Chau', N'Phường Mộc Châu', N'Moc Chau Ward', N'moc_chau', N'34725', N'14', 3),
    (N'03982', N'Thảo Nguyên', N'Thao Nguyen', N'Phường Thảo Nguyên', N'Thao Nguyen Ward', N'thao_nguyen', N'34722', N'14', 3),
    (N'03985', N'Chiềng Sơn', N'Chieng Son', N'Xã Chiềng Sơn', N'Chieng Son Commune', N'chieng_son', N'34718', N'14', 4),
    (N'03997', N'Tân Yên', N'Tan Yen', N'Xã Tân Yên', N'Tan Yen Commune', N'tan_yen', N'34711', N'14', 4),
    (N'04000', N'Đoàn Kết', N'Doan Ket', N'Xã Đoàn Kết', N'Doan Ket Commune', N'doan_ket', N'34709', N'14', 4),
    (N'04006', N'Song Khủa', N'Song Khua', N'Xã Song Khủa', N'Song Khua Commune', N'song_khua', N'34812', N'14', 4),
    (N'04018', N'Tô Múa', N'To Mua', N'Xã Tô Múa', N'To Mua Commune', N'to_mua', N'34815', N'14', 4),
    (N'04033', N'Vân Sơn', N'Van Son', N'Phường Vân Sơn', N'Van Son Ward', N'van_son', N'34724', N'14', 3),
    (N'04045', N'Lóng Sập', N'Long Sap', N'Xã Lóng Sập', N'Long Sap Commune', N'long_sap', N'34717', N'14', 4),
    (N'04048', N'Vân Hồ', N'Van Ho', N'Xã Vân Hồ', N'Van Ho Commune', N'van_ho', N'34806', N'14', 4),
    (N'04057', N'Xuân Nha', N'Xuan Nha', N'Xã Xuân Nha', N'Xuan Nha Commune', N'xuan_nha', N'34818', N'14', 4),
    (N'04075', N'Yên Châu', N'Yen Chau', N'Xã Yên Châu', N'Yen Chau Commune', N'yen_chau', N'34656', N'14', 4),
    (N'04078', N'Chiềng Hặc', N'Chieng Hac', N'Xã Chiềng Hặc', N'Chieng Hac Commune', N'chieng_hac', N'34666', N'14', 4),
    (N'04087', N'Yên Sơn', N'Yen Son', N'Xã Yên Sơn', N'Yen Son Commune', N'yen_son', N'34662', N'14', 4),
    (N'04096', N'Lóng Phiêng', N'Long Phieng', N'Xã Lóng Phiêng', N'Long Phieng Commune', N'long_phieng', N'34667', N'14', 4),
    (N'04099', N'Phiêng Khoài', N'Phieng Khoai', N'Xã Phiêng Khoài', N'Phieng Khoai Commune', N'phieng_khoai', N'34664', N'14', 4),
    (N'04105', N'Mai Sơn', N'Mai Son', N'Xã Mai Sơn', N'Mai Son Commune', N'mai_son', N'34528', N'14', 4),
    (N'04108', N'Chiềng Sung', N'Chieng Sung', N'Xã Chiềng Sung', N'Chieng Sung Commune', N'chieng_sung', N'34510', N'14', 4),
    (N'04117', N'Mường Chanh', N'Muong Chanh', N'Xã Mường Chanh', N'Muong Chanh Commune', N'muong_chanh', N'34516', N'14', 4),
    (N'04123', N'Chiềng Mung', N'Chieng Mung', N'Xã Chiềng Mung', N'Chieng Mung Commune', N'chieng_mung', N'34513', N'14', 4),
    (N'04132', N'Chiềng Mai', N'Chieng Mai', N'Xã Chiềng Mai', N'Chieng Mai Commune', N'chieng_mai', N'34520', N'14', 4),
    (N'04136', N'Tà Hộc', N'Ta Hoc', N'Xã Tà Hộc', N'Ta Hoc Commune', N'ta_hoc', N'34508', N'14', 4),
    (N'04144', N'Phiêng Cằm', N'Phieng Cam', N'Xã Phiêng Cằm', N'Phieng Cam Commune', N'phieng_cam', N'34518', N'14', 4),
    (N'04159', N'Phiêng Pằn', N'Phieng Pan', N'Xã Phiêng Pằn', N'Phieng Pan Commune', N'phieng_pan', N'34524', N'14', 4),
    (N'04168', N'Sông Mã', N'Song Ma', N'Xã Sông Mã', N'Song Ma Commune', N'song_ma', N'34406', N'14', 4),
    (N'04171', N'Bó Sinh', N'Bo Sinh', N'Xã Bó Sinh', N'Bo Sinh Commune', N'bo_sinh', N'34412', N'14', 4),
    (N'04183', N'Mường Lầm', N'Muong Lam', N'Xã Mường Lầm', N'Muong Lam Commune', N'muong_lam', N'34411', N'14', 4),
    (N'04186', N'Nậm Ty', N'Nam Ty', N'Xã Nậm Ty', N'Nam Ty Commune', N'nam_ty', N'34409', N'14', 4),
    (N'04195', N'Chiềng Sơ', N'Chieng So', N'Xã Chiềng Sơ', N'Chieng So Commune', N'chieng_so', N'34417', N'14', 4),
    (N'04204', N'Chiềng Khoong', N'Chieng Khoong', N'Xã Chiềng Khoong', N'Chieng Khoong Commune', N'chieng_khoong', N'34407', N'14', 4),
    (N'04210', N'Huổi Một', N'Huoi Mot', N'Xã Huổi Một', N'Huoi Mot Commune', N'huoi_mot', N'34419', N'14', 4),
    (N'04219', N'Mường Hung', N'Muong Hung', N'Xã Mường Hung', N'Muong Hung Commune', N'muong_hung', N'34421', N'14', 4),
    (N'04222', N'Chiềng Khương', N'Chieng Khuong', N'Xã Chiềng Khương', N'Chieng Khuong Commune', N'chieng_khuong', N'34422', N'14', 4),
    (N'04228', N'Púng Bánh', N'Pung Banh', N'Xã Púng Bánh', N'Pung Banh Commune', N'pung_banh', N'34458', N'14', 4),
    (N'04231', N'Sốp Cộp', N'Sop Cop', N'Xã Sốp Cộp', N'Sop Cop Commune', N'sop_cop', N'34456', N'14', 4),
    (N'04240', N'Mường Lèo', N'Muong Leo', N'Xã Mường Lèo', N'Muong Leo Commune', N'muong_leo', N'34460', N'14', 4),
    (N'04246', N'Mường Lạn', N'Muong Lan', N'Xã Mường Lạn', N'Muong Lan Commune', N'muong_lan', N'34463', N'14', 4),
    (N'04252', N'Yên Bái', N'Yen Bai', N'Phường Yên Bái', N'Yen Bai Ward', N'yen_bai', N'33123', N'15', 3),
    (N'04273', N'Nam Cường', N'Nam Cuong', N'Phường Nam Cường', N'Nam Cuong Ward', N'nam_cuong', N'33110', N'15', 3),
    (N'04279', N'Văn Phú', N'Van Phu', N'Phường Văn Phú', N'Van Phu Ward', N'van_phu', N'33118', N'15', 3),
    (N'04288', N'Nghĩa Lộ', N'Nghia Lo', N'Phường Nghĩa Lộ', N'Nghia Lo Ward', N'nghia_lo', N'33713', N'15', 3),
    (N'04303', N'Lục Yên', N'Luc Yen', N'Xã Lục Yên', N'Luc Yen Commune', N'luc_yen', N'33330', N'15', 4),
    (N'04309', N'Lâm Thượng', N'Lam Thuong', N'Xã Lâm Thượng', N'Lam Thuong Commune', N'lam_thuong', N'33312', N'15', 4),
    (N'04336', N'Tân Lĩnh', N'Tan Linh', N'Xã Tân Lĩnh', N'Tan Linh Commune', N'tan_linh', N'33316', N'15', 4),
    (N'04342', N'Khánh Hoà', N'Khanh Hoa', N'Xã Khánh Hoà', N'Khanh Hoa Commune', N'khanh_hoa', N'33319', N'15', 4),
    (N'04345', N'Mường Lai', N'Muong Lai', N'Xã Mường Lai', N'Muong Lai Commune', N'muong_lai', N'33308', N'15', 4),
    (N'04363', N'Phúc Lợi', N'Phuc Loi', N'Xã Phúc Lợi', N'Phuc Loi Commune', N'phuc_loi', N'33323', N'15', 4),
    (N'04375', N'Mậu A', N'Mau A', N'Xã Mậu A', N'Mau A Commune', N'mau_a', N'33406', N'15', 4),
    (N'04381', N'Lâm Giang', N'Lam Giang', N'Xã Lâm Giang', N'Lam Giang Commune', N'lam_giang', N'33411', N'15', 4),
    (N'04387', N'Châu Quế', N'Chau Que', N'Xã Châu Quế', N'Chau Que Commune', N'chau_que', N'33433', N'15', 4),
    (N'04399', N'Đông Cuông', N'Dong Cuong', N'Xã Đông Cuông', N'Dong Cuong Commune', N'dong_cuong', N'33416', N'15', 4),
    (N'04402', N'Phong Dụ Hạ', N'Phong Du Ha', N'Xã Phong Dụ Hạ', N'Phong Du Ha Commune', N'phong_du_ha', N'33417', N'15', 4),
    (N'04423', N'Phong Dụ Thượng', N'Phong Du Thuong', N'Xã Phong Dụ Thượng', N'Phong Du Thuong Commune', N'phong_du_thuong', N'33418', N'15', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'04429', N'Tân Hợp', N'Tan Hop', N'Xã Tân Hợp', N'Tan Hop Commune', N'tan_hop', N'33420', N'15', 4),
    (N'04441', N'Xuân Ái', N'Xuan Ai', N'Xã Xuân Ái', N'Xuan Ai Commune', N'xuan_ai', N'33428', N'15', 4),
    (N'04450', N'Mỏ Vàng', N'Mo Vang', N'Xã Mỏ Vàng', N'Mo Vang Commune', N'mo_vang', N'33425', N'15', 4),
    (N'04456', N'Mù Cang Chải', N'Mu Cang Chai', N'Xã Mù Cang Chải', N'Mu Cang Chai Commune', N'mu_cang_chai', N'33506', N'15', 4),
    (N'04462', N'Nậm Có', N'Nam Co', N'Xã Nậm Có', N'Nam Co Commune', N'nam_co', N'33519', N'15', 4),
    (N'04465', N'Khao Mang', N'Khao Mang', N'Xã Khao Mang', N'Khao Mang Commune', N'khao_mang', N'33508', N'15', 4),
    (N'04474', N'Lao Chải', N'Lao Chai', N'Xã Lao Chải', N'Lao Chai Commune', N'lao_chai', N'33510', N'15', 4),
    (N'04489', N'Chế Tạo', N'Che Tao', N'Xã Chế Tạo', N'Che Tao Commune', N'che_tao', N'33512', N'15', 4),
    (N'04492', N'Púng Luông', N'Pung Luong', N'Xã Púng Luông', N'Pung Luong Commune', N'pung_luong', N'33514', N'15', 4),
    (N'04498', N'Trấn Yên', N'Tran Yen', N'Xã Trấn Yên', N'Tran Yen Commune', N'tran_yen', N'33928', N'15', 4),
    (N'04531', N'Quy Mông', N'Quy Mong', N'Xã Quy Mông', N'Quy Mong Commune', N'quy_mong', N'33913', N'15', 4),
    (N'04537', N'Lương Thịnh', N'Luong Thinh', N'Xã Lương Thịnh', N'Luong Thinh Commune', N'luong_thinh', N'33923', N'15', 4),
    (N'04543', N'Âu Lâu', N'Au Lau', N'Phường Âu Lâu', N'Au Lau Ward', N'au_lau', N'33112', N'15', 3),
    (N'04564', N'Việt Hồng', N'Viet Hong', N'Xã Việt Hồng', N'Viet Hong Commune', N'viet_hong', N'33918', N'15', 4),
    (N'04576', N'Hưng Khánh', N'Hung Khanh', N'Xã Hưng Khánh', N'Hung Khanh Commune', N'hung_khanh', N'33916', N'15', 4),
    (N'04585', N'Hạnh Phúc', N'Hanh Phuc', N'Xã Hạnh Phúc', N'Hanh Phuc Commune', N'hanh_phuc', N'33618', N'15', 4),
    (N'04603', N'Tà Xi Láng', N'Ta Xi Lang', N'Xã Tà Xi Láng', N'Ta Xi Lang Commune', N'ta_xi_lang', N'33615', N'15', 4),
    (N'04606', N'Trạm Tấu', N'Tram Tau', N'Xã Trạm Tấu', N'Tram Tau Commune', N'tram_tau', N'33609', N'15', 4),
    (N'04609', N'Phình Hồ', N'Phinh Ho', N'Xã Phình Hồ', N'Phinh Ho Commune', N'phinh_ho', N'33616', N'15', 4),
    (N'04630', N'Tú Lệ', N'Tu Le', N'Xã Tú Lệ', N'Tu Le Commune', N'tu_le', N'33814', N'15', 4),
    (N'04636', N'Gia Hội', N'Gia Hoi', N'Xã Gia Hội', N'Gia Hoi Commune', N'gia_hoi', N'33812', N'15', 4),
    (N'04651', N'Sơn Lương', N'Son Luong', N'Xã Sơn Lương', N'Son Luong Commune', N'son_luong', N'33816', N'15', 4),
    (N'04660', N'Liên Sơn', N'Lien Son', N'Xã Liên Sơn', N'Lien Son Commune', N'lien_son', N'33837', N'15', 4),
    (N'04663', N'Trung Tâm', N'Trung Tam', N'Phường Trung Tâm', N'Trung Tam Ward', N'trung_tam', N'33706', N'15', 3),
    (N'04672', N'Văn Chấn', N'Van Chan', N'Xã Văn Chấn', N'Van Chan Commune', N'van_chan', N'33838', N'15', 4),
    (N'04681', N'Cầu Thia', N'Cau Thia', N'Phường Cầu Thia', N'Cau Thia Ward', N'cau_thia', N'33712', N'15', 3),
    (N'04693', N'Cát Thịnh', N'Cat Thinh', N'Xã Cát Thịnh', N'Cat Thinh Commune', N'cat_thinh', N'33828', N'15', 4),
    (N'04699', N'Chấn Thịnh', N'Chan Thinh', N'Xã Chấn Thịnh', N'Chan Thinh Commune', N'chan_thinh', N'33833', N'15', 4),
    (N'04705', N'Thượng Bằng La', N'Thuong Bang La', N'Xã Thượng Bằng La', N'Thuong Bang La Commune', N'thuong_bang_la', N'33829', N'15', 4),
    (N'04711', N'Nghĩa Tâm', N'Nghia Tam', N'Xã Nghĩa Tâm', N'Nghia Tam Commune', N'nghia_tam', N'33831', N'15', 4),
    (N'04714', N'Yên Bình', N'Yen Binh', N'Xã Yên Bình', N'Yen Binh Commune', N'yen_binh', N'33206', N'15', 4),
    (N'04717', N'Thác Bà', N'Thac Ba', N'Xã Thác Bà', N'Thac Ba Commune', N'thac_ba', N'33231', N'15', 4),
    (N'04726', N'Cảm Nhân', N'Cam Nhan', N'Xã Cảm Nhân', N'Cam Nhan Commune', N'cam_nhan', N'33215', N'15', 4),
    (N'04744', N'Yên Thành', N'Yen Thanh', N'Xã Yên Thành', N'Yen Thanh Commune', N'yen_thanh', N'33212', N'15', 4),
    (N'04750', N'Bảo Ái', N'Bao Ai', N'Xã Bảo Ái', N'Bao Ai Commune', N'bao_ai', N'33221', N'15', 4),
    (N'04792', N'Tân Hoà', N'Tan Hoa', N'Phường Tân Hoà', N'Tan Hoa Ward', N'tan_hoa', N'36111', N'25', 3),
    (N'04795', N'Hoà Bình', N'Hoa Binh', N'Phường Hoà Bình', N'Hoa Binh Ward', N'hoa_binh', N'36122', N'25', 3),
    (N'04828', N'Thống Nhất', N'Thong Nhat', N'Phường Thống Nhất', N'Thong Nhat Ward', N'thong_nhat', N'36118', N'25', 3),
    (N'04831', N'Đà Bắc', N'Da Bac', N'Xã Đà Bắc', N'Da Bac Commune', N'da_bac', N'36306', N'25', 4),
    (N'04846', N'Đức Nhàn', N'Duc Nhan', N'Xã Đức Nhàn', N'Duc Nhan Commune', N'duc_nhan', N'36326', N'25', 4),
    (N'04849', N'Tân Pheo', N'Tan Pheo', N'Xã Tân Pheo', N'Tan Pheo Commune', N'tan_pheo', N'36310', N'25', 4),
    (N'04873', N'Quy Đức', N'Quy Duc', N'Xã Quy Đức', N'Quy Duc Commune', N'quy_duc', N'36327', N'25', 4),
    (N'04876', N'Cao Sơn', N'Cao Son', N'Xã Cao Sơn', N'Cao Son Commune', N'cao_son', N'36322', N'25', 4),
    (N'04891', N'Tiền Phong', N'Tien Phong', N'Xã Tiền Phong', N'Tien Phong Commune', N'tien_phong', N'36321', N'25', 4),
    (N'04894', N'Kỳ Sơn', N'Ky Son', N'Phường Kỳ Sơn', N'Ky Son Ward', N'ky_son', N'36121', N'25', 3),
    (N'04897', N'Thịnh Minh', N'Thinh Minh', N'Xã Thịnh Minh', N'Thinh Minh Commune', N'thinh_minh', N'36127', N'25', 4),
    (N'04924', N'Lương Sơn', N'Luong Son', N'Xã Lương Sơn', N'Luong Son Commune', N'luong_son', N'36256', N'25', 4),
    (N'04930', N'Yên Xuân', N'Yen Xuan', N'Xã Yên Xuân', N'Yen Xuan Commune', N'yen_xuan', N'13132', N'01', 4),
    (N'04960', N'Liên Sơn', N'Lien Son', N'Xã Liên Sơn', N'Lien Son Commune', N'lien_son', N'36275', N'25', 4),
    (N'04978', N'Kim Bôi', N'Kim Boi', N'Xã Kim Bôi', N'Kim Boi Commune', N'kim_boi', N'36925', N'25', 4),
    (N'04990', N'Nật Sơn', N'Nat Son', N'Xã Nật Sơn', N'Nat Son Commune', N'nat_son', N'36937', N'25', 4),
    (N'05014', N'Mường Động', N'Muong Dong', N'Xã Mường Động', N'Muong Dong Commune', N'muong_dong', N'36934', N'25', 4),
    (N'05047', N'Cao Dương', N'Cao Duong', N'Xã Cao Dương', N'Cao Duong Commune', N'cao_duong', N'36272', N'25', 4),
    (N'05068', N'Hợp Kim', N'Hop Kim', N'Xã Hợp Kim', N'Hop Kim Commune', N'hop_kim', N'36936', N'25', 4),
    (N'05086', N'Dũng Tiến', N'Dung Tien', N'Xã Dũng Tiến', N'Dung Tien Commune', N'dung_tien', N'36935', N'25', 4),
    (N'05089', N'Cao Phong', N'Cao Phong', N'Xã Cao Phong', N'Cao Phong Commune', N'cao_phong', N'36506', N'25', 4),
    (N'05092', N'Thung Nai', N'Thung Nai', N'Xã Thung Nai', N'Thung Nai Commune', N'thung_nai', N'36511', N'25', 4),
    (N'05116', N'Mường Thàng', N'Muong Thang', N'Xã Mường Thàng', N'Muong Thang Commune', N'muong_thang', N'36519', N'25', 4),
    (N'05128', N'Tân Lạc', N'Tan Lac', N'Xã Tân Lạc', N'Tan Lac Commune', N'tan_lac', N'36580', N'25', 4),
    (N'05134', N'Mường Hoa', N'Muong Hoa', N'Xã Mường Hoa', N'Muong Hoa Commune', N'muong_hoa', N'36583', N'25', 4),
    (N'05152', N'Vân Sơn', N'Van Son', N'Xã Vân Sơn', N'Van Son Commune', N'van_son', N'36568', N'25', 4),
    (N'05158', N'Mường Bi', N'Muong Bi', N'Xã Mường Bi', N'Muong Bi Commune', N'muong_bi', N'36581', N'25', 4),
    (N'05191', N'Toàn Thắng', N'Toan Thang', N'Xã Toàn Thắng', N'Toan Thang Commune', N'toan_thang', N'36582', N'25', 4),
    (N'05200', N'Mai Châu', N'Mai Chau', N'Xã Mai Châu', N'Mai Chau Commune', N'mai_chau', N'36406', N'25', 4),
    (N'05206', N'Tân Mai', N'Tan Mai', N'Xã Tân Mai', N'Tan Mai Commune', N'tan_mai', N'36429', N'25', 4),
    (N'05212', N'Pà Cò', N'Pa Co', N'Xã Pà Cò', N'Pa Co Commune', N'pa_co', N'36414', N'25', 4),
    (N'05245', N'Bao La', N'Bao La', N'Xã Bao La', N'Bao La Commune', N'bao_la', N'36418', N'25', 4),
    (N'05251', N'Mai Hạ', N'Mai Ha', N'Xã Mai Hạ', N'Mai Ha Commune', N'mai_ha', N'36423', N'25', 4),
    (N'05266', N'Lạc Sơn', N'Lac Son', N'Xã Lạc Sơn', N'Lac Son Commune', N'lac_son', N'36635', N'25', 4),
    (N'05287', N'Mường Vang', N'Muong Vang', N'Xã Mường Vang', N'Muong Vang Commune', N'muong_vang', N'36636', N'25', 4),
    (N'05290', N'Nhân Nghĩa', N'Nhan Nghia', N'Xã Nhân Nghĩa', N'Nhan Nghia Commune', N'nhan_nghia', N'36615', N'25', 4),
    (N'05293', N'Thượng Cốc', N'Thuong Coc', N'Xã Thượng Cốc', N'Thuong Coc Commune', N'thuong_coc', N'36618', N'25', 4),
    (N'05305', N'Yên Phú', N'Yen Phu', N'Xã Yên Phú', N'Yen Phu Commune', N'yen_phu', N'36607', N'25', 4),
    (N'05323', N'Quyết Thắng', N'Quyet Thang', N'Xã Quyết Thắng', N'Quyet Thang Commune', N'quyet_thang', N'36619', N'25', 4),
    (N'05329', N'Ngọc Sơn', N'Ngoc Son', N'Xã Ngọc Sơn', N'Ngoc Son Commune', N'ngoc_son', N'36624', N'25', 4),
    (N'05347', N'Đại Đồng', N'Dai Dong', N'Xã Đại Đồng', N'Dai Dong Commune', N'dai_dong', N'36637', N'25', 4),
    (N'05353', N'Yên Thuỷ', N'Yen Thuy', N'Xã Yên Thuỷ', N'Yen Thuy Commune', N'yen_thuy', N'36719', N'25', 4),
    (N'05362', N'Lạc Lương', N'Lac Luong', N'Xã Lạc Lương', N'Lac Luong Commune', N'lac_luong', N'36711', N'25', 4),
    (N'05386', N'Yên Trị', N'Yen Tri', N'Xã Yên Trị', N'Yen Tri Commune', N'yen_tri', N'36716', N'25', 4),
    (N'05392', N'Lạc Thuỷ', N'Lac Thuy', N'Xã Lạc Thuỷ', N'Lac Thuy Commune', N'lac_thuy', N'36821', N'25', 4),
    (N'05395', N'An Nghĩa', N'An Nghia', N'Xã An Nghĩa', N'An Nghia Commune', N'an_nghia', N'36822', N'25', 4),
    (N'05425', N'An Bình', N'An Binh', N'Xã An Bình', N'An Binh Commune', N'an_binh', N'36818', N'25', 4),
    (N'05443', N'Phan Đình Phùng', N'Phan Dinh Phung', N'Phường Phan Đình Phùng', N'Phan Dinh Phung Ward', N'phan_dinh_phung', N'24124', N'19', 3),
    (N'05455', N'Quyết Thắng', N'Quyet Thang', N'Phường Quyết Thắng', N'Quyet Thang Ward', N'quyet_thang', N'24119', N'19', 3),
    (N'05467', N'Gia Sàng', N'Gia Sang', N'Phường Gia Sàng', N'Gia Sang Ward', N'gia_sang', N'24127', N'19', 3),
    (N'05482', N'Quan Triều', N'Quan Trieu', N'Phường Quan Triều', N'Quan Trieu Ward', N'quan_trieu', N'24114', N'19', 3),
    (N'05488', N'Đại Phúc', N'Dai Phuc', N'Xã Đại Phúc', N'Dai Phuc Commune', N'dai_phuc', N'24138', N'19', 4),
    (N'05500', N'Tích Lương', N'Tich Luong', N'Phường Tích Lương', N'Tich Luong Ward', N'tich_luong', N'24131', N'19', 3),
    (N'05503', N'Tân Cương', N'Tan Cuong', N'Xã Tân Cương', N'Tan Cuong Commune', N'tan_cuong', N'24129', N'19', 4),
    (N'05518', N'Sông Công', N'Song Cong', N'Phường Sông Công', N'Song Cong Ward', N'song_cong', N'24817', N'19', 3),
    (N'05528', N'Bách Quang', N'Bach Quang', N'Phường Bách Quang', N'Bach Quang Ward', N'bach_quang', N'24806', N'19', 3),
    (N'05533', N'Bá Xuyên', N'Ba Xuyen', N'Phường Bá Xuyên', N'Ba Xuyen Ward', N'ba_xuyen', N'24807', N'19', 3),
    (N'05542', N'Lam Vỹ', N'Lam Vy', N'Xã Lam Vỹ', N'Lam Vy Commune', N'lam_vy', N'24509', N'19', 4),
    (N'05551', N'Kim Phượng', N'Kim Phuong', N'Xã Kim Phượng', N'Kim Phuong Commune', N'kim_phuong', N'24512', N'19', 4),
    (N'05563', N'Phượng Tiến', N'Phuong Tien', N'Xã Phượng Tiến', N'Phuong Tien Commune', N'phuong_tien', N'24529', N'19', 4),
    (N'05569', N'Định Hoá', N'Dinh Hoa', N'Xã Định Hoá', N'Dinh Hoa Commune', N'dinh_hoa', N'24530', N'19', 4),
    (N'05581', N'Trung Hội', N'Trung Hoi', N'Xã Trung Hội', N'Trung Hoi Commune', N'trung_hoi', N'24528', N'19', 4),
    (N'05587', N'Bình Yên', N'Binh Yen', N'Xã Bình Yên', N'Binh Yen Commune', N'binh_yen', N'24524', N'19', 4),
    (N'05602', N'Phú Đình', N'Phu Dinh', N'Xã Phú Đình', N'Phu Dinh Commune', N'phu_dinh', N'24521', N'19', 4),
    (N'05605', N'Bình Thành', N'Binh Thanh', N'Xã Bình Thành', N'Binh Thanh Commune', N'binh_thanh', N'24522', N'19', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'05611', N'Phú Lương', N'Phu Luong', N'Xã Phú Lương', N'Phu Luong Commune', N'phu_luong', N'24421', N'19', 4),
    (N'05620', N'Yên Trạch', N'Yen Trach', N'Xã Yên Trạch', N'Yen Trach Commune', N'yen_trach', N'24410', N'19', 4),
    (N'05632', N'Hợp Thành', N'Hop Thanh', N'Xã Hợp Thành', N'Hop Thanh Commune', N'hop_thanh', N'24413', N'19', 4),
    (N'05641', N'Vô Tranh', N'Vo Tranh', N'Xã Vô Tranh', N'Vo Tranh Commune', N'vo_tranh', N'24418', N'19', 4),
    (N'05662', N'Trại Cau', N'Trai Cau', N'Xã Trại Cau', N'Trai Cau Commune', N'trai_cau', N'24216', N'19', 4),
    (N'05665', N'Văn Lăng', N'Van Lang', N'Xã Văn Lăng', N'Van Lang Commune', N'van_lang', N'24211', N'19', 4),
    (N'05674', N'Quang Sơn', N'Quang Son', N'Xã Quang Sơn', N'Quang Son Commune', N'quang_son', N'24209', N'19', 4),
    (N'05680', N'Văn Hán', N'Van Han', N'Xã Văn Hán', N'Van Han Commune', N'van_han', N'24220', N'19', 4),
    (N'05692', N'Đồng Hỷ', N'Dong Hy', N'Xã Đồng Hỷ', N'Dong Hy Commune', N'dong_hy', N'24221', N'19', 4),
    (N'05707', N'Nam Hoà', N'Nam Hoa', N'Xã Nam Hoà', N'Nam Hoa Commune', N'nam_hoa', N'24215', N'19', 4),
    (N'05710', N'Linh Sơn', N'Linh Son', N'Phường Linh Sơn', N'Linh Son Ward', N'linh_son', N'24107', N'19', 3),
    (N'05716', N'Võ Nhai', N'Vo Nhai', N'Xã Võ Nhai', N'Vo Nhai Commune', N'vo_nhai', N'24321', N'19', 4),
    (N'05719', N'Sảng Mộc', N'Sang Moc', N'Xã Sảng Mộc', N'Sang Moc Commune', N'sang_moc', N'24309', N'19', 4),
    (N'05722', N'Nghinh Tường', N'Nghinh Tuong', N'Xã Nghinh Tường', N'Nghinh Tuong Commune', N'nghinh_tuong', N'24308', N'19', 4),
    (N'05725', N'Thần Sa', N'Than Sa', N'Xã Thần Sa', N'Than Sa Commune', N'than_sa', N'24322', N'19', 4),
    (N'05740', N'La Hiên', N'La Hien', N'Xã La Hiên', N'La Hien Commune', N'la_hien', N'24314', N'19', 4),
    (N'05746', N'Tràng Xá', N'Trang Xa', N'Xã Tràng Xá', N'Trang Xa Commune', N'trang_xa', N'24317', N'19', 4),
    (N'05755', N'Dân Tiến', N'Dan Tien', N'Xã Dân Tiến', N'Dan Tien Commune', N'dan_tien', N'24318', N'19', 4),
    (N'05773', N'Phú Xuyên', N'Phu Xuyen', N'Xã Phú Xuyên', N'Phu Xuyen Commune', N'phu_xuyen', N'24615', N'19', 4),
    (N'05776', N'Đức Lương', N'Duc Luong', N'Xã Đức Lương', N'Duc Luong Commune', N'duc_luong', N'24609', N'19', 4),
    (N'05788', N'Phú Lạc', N'Phu Lac', N'Xã Phú Lạc', N'Phu Lac Commune', N'phu_lac', N'24608', N'19', 4),
    (N'05800', N'Phú Thịnh', N'Phu Thinh', N'Xã Phú Thịnh', N'Phu Thinh Commune', N'phu_thinh', N'24616', N'19', 4),
    (N'05809', N'An Khánh', N'An Khanh', N'Xã An Khánh', N'An Khanh Commune', N'an_khanh', N'24635', N'19', 4),
    (N'05818', N'La Bằng', N'La Bang', N'Xã La Bằng', N'La Bang Commune', N'la_bang', N'24618', N'19', 4),
    (N'05830', N'Đại Từ', N'Dai Tu', N'Xã Đại Từ', N'Dai Tu Commune', N'dai_tu', N'24636', N'19', 4),
    (N'05845', N'Vạn Phú', N'Van Phu', N'Xã Vạn Phú', N'Van Phu Commune', N'van_phu', N'24624', N'19', 4),
    (N'05851', N'Quân Chu', N'Quan Chu', N'Xã Quân Chu', N'Quan Chu Commune', N'quan_chu', N'24627', N'19', 4),
    (N'05857', N'Phúc Thuận', N'Phuc Thuan', N'Phường Phúc Thuận', N'Phuc Thuan Ward', N'phuc_thuan', N'24715', N'19', 3),
    (N'05860', N'Phổ Yên', N'Pho Yen', N'Phường Phổ Yên', N'Pho Yen Ward', N'pho_yen', N'24724', N'19', 3),
    (N'05881', N'Thành Công', N'Thanh Cong', N'Xã Thành Công', N'Thanh Cong Commune', N'thanh_cong', N'24712', N'19', 4),
    (N'05890', N'Vạn Xuân', N'Van Xuan', N'Phường Vạn Xuân', N'Van Xuan Ward', N'van_xuan', N'24725', N'19', 3),
    (N'05899', N'Trung Thành', N'Trung Thanh', N'Phường Trung Thành', N'Trung Thanh Ward', N'trung_thanh', N'24717', N'19', 3),
    (N'05908', N'Phú Bình', N'Phu Binh', N'Xã Phú Bình', N'Phu Binh Commune', N'phu_binh', N'24926', N'19', 4),
    (N'05917', N'Tân Khánh', N'Tan Khanh', N'Xã Tân Khánh', N'Tan Khanh Commune', N'tan_khanh', N'24910', N'19', 4),
    (N'05923', N'Tân Thành', N'Tan Thanh', N'Xã Tân Thành', N'Tan Thanh Commune', N'tan_thanh', N'24908', N'19', 4),
    (N'05941', N'Điềm Thuỵ', N'Diem Thuy', N'Xã Điềm Thuỵ', N'Diem Thuy Commune', N'diem_thuy', N'24916', N'19', 4),
    (N'05953', N'Kha Sơn', N'Kha Son', N'Xã Kha Sơn', N'Kha Son Commune', N'kha_son', N'24921', N'19', 4),
    (N'05977', N'Đông Kinh', N'Dong Kinh', N'Phường Đông Kinh', N'Dong Kinh Ward', N'dong_kinh', N'25107', N'20', 3),
    (N'05983', N'Lương Văn Tri', N'Luong Van Tri', N'Phường Lương Văn Tri', N'Luong Van Tri Ward', N'luong_van_tri', N'25114', N'20', 3),
    (N'05986', N'Tam Thanh', N'Tam Thanh', N'Phường Tam Thanh', N'Tam Thanh Ward', N'tam_thanh', N'25110', N'20', 3),
    (N'06001', N'Đoàn Kết', N'Doan Ket', N'Xã Đoàn Kết', N'Doan Ket Commune', N'doan_ket', N'25314', N'20', 4),
    (N'06004', N'Quốc Khánh', N'Quoc Khanh', N'Xã Quốc Khánh', N'Quoc Khanh Commune', N'quoc_khanh', N'25309', N'20', 4),
    (N'06019', N'Tân Tiến', N'Tan Tien', N'Xã Tân Tiến', N'Tan Tien Commune', N'tan_tien', N'25317', N'20', 4),
    (N'06037', N'Kháng Chiến', N'Khang Chien', N'Xã Kháng Chiến', N'Khang Chien Commune', N'khang_chien', N'25323', N'20', 4),
    (N'06040', N'Thất Khê', N'That Khe', N'Xã Thất Khê', N'That Khe Commune', N'that_khe', N'25306', N'20', 4),
    (N'06046', N'Tràng Định', N'Trang Dinh', N'Xã Tràng Định', N'Trang Dinh Commune', N'trang_dinh', N'25329', N'20', 4),
    (N'06058', N'Quốc Việt', N'Quoc Viet', N'Xã Quốc Việt', N'Quoc Viet Commune', N'quoc_viet', N'25325', N'20', 4),
    (N'06073', N'Hoa Thám', N'Hoa Tham', N'Xã Hoa Thám', N'Hoa Tham Commune', N'hoa_tham', N'25410', N'20', 4),
    (N'06076', N'Quý Hoà', N'Quy Hoa', N'Xã Quý Hoà', N'Quy Hoa Commune', N'quy_hoa', N'25413', N'20', 4),
    (N'06079', N'Hồng Phong', N'Hong Phong', N'Xã Hồng Phong', N'Hong Phong Commune', N'hong_phong', N'25409', N'20', 4),
    (N'06085', N'Thiện Hoà', N'Thien Hoa', N'Xã Thiện Hoà', N'Thien Hoa Commune', N'thien_hoa', N'25417', N'20', 4),
    (N'06091', N'Thiện Thuật', N'Thien Thuat', N'Xã Thiện Thuật', N'Thien Thuat Commune', N'thien_thuat', N'25416', N'20', 4),
    (N'06103', N'Thiện Long', N'Thien Long', N'Xã Thiện Long', N'Thien Long Commune', N'thien_long', N'25418', N'20', 4),
    (N'06112', N'Bình Gia', N'Binh Gia', N'Xã Bình Gia', N'Binh Gia Commune', N'binh_gia', N'25406', N'20', 4),
    (N'06115', N'Tân Văn', N'Tan Van', N'Xã Tân Văn', N'Tan Van Commune', N'tan_van', N'25423', N'20', 4),
    (N'06124', N'Na Sầm', N'Na Sam', N'Xã Na Sầm', N'Na Sam Commune', N'na_sam', N'25206', N'20', 4),
    (N'06148', N'Thuỵ Hùng', N'Thuy Hung', N'Xã Thuỵ Hùng', N'Thuy Hung Commune', N'thuy_hung', N'25209', N'20', 4),
    (N'06151', N'Hội Hoan', N'Hoi Hoan', N'Xã Hội Hoan', N'Hoi Hoan Commune', N'hoi_hoan', N'25214', N'20', 4),
    (N'06154', N'Văn Lãng', N'Van Lang', N'Xã Văn Lãng', N'Van Lang Commune', N'van_lang', N'25226', N'20', 4),
    (N'06172', N'Hoàng Văn Thụ', N'Hoang Van Thu', N'Xã Hoàng Văn Thụ', N'Hoang Van Thu Commune', N'hoang_van_thu', N'25223', N'20', 4),
    (N'06184', N'Đồng Đăng', N'Dong Dang', N'Xã Đồng Đăng', N'Dong Dang Commune', N'dong_dang', N'25164', N'20', 4),
    (N'06187', N'Kỳ Lừa', N'Ky Lua', N'Phường Kỳ Lừa', N'Ky Lua Ward', N'ky_lua', N'25115', N'20', 3),
    (N'06196', N'Ba Sơn', N'Ba Son', N'Xã Ba Sơn', N'Ba Son Commune', N'ba_son', N'25181', N'20', 4),
    (N'06211', N'Cao Lộc', N'Cao Loc', N'Xã Cao Lộc', N'Cao Loc Commune', N'cao_loc', N'25179', N'20', 4),
    (N'06220', N'Công Sơn', N'Cong Son', N'Xã Công Sơn', N'Cong Son Commune', N'cong_son', N'25176', N'20', 4),
    (N'06253', N'Văn Quan', N'Van Quan', N'Xã Văn Quan', N'Van Quan Commune', N'van_quan', N'25506', N'20', 4),
    (N'06280', N'Điềm He', N'Diem He', N'Xã Điềm He', N'Diem He Commune', N'diem_he', N'25508', N'20', 4),
    (N'06286', N'Khánh Khê', N'Khanh Khe', N'Xã Khánh Khê', N'Khanh Khe Commune', N'khanh_khe', N'25526', N'20', 4),
    (N'06298', N'Yên Phúc', N'Yen Phuc', N'Xã Yên Phúc', N'Yen Phuc Commune', N'yen_phuc', N'25518', N'20', 4),
    (N'06313', N'Tri Lễ', N'Tri Le', N'Xã Tri Lễ', N'Tri Le Commune', N'tri_le', N'25516', N'20', 4),
    (N'06316', N'Tân Đoàn', N'Tan Doan', N'Xã Tân Đoàn', N'Tan Doan Commune', N'tan_doan', N'25523', N'20', 4),
    (N'06325', N'Bắc Sơn', N'Bac Son', N'xã Bắc Sơn', N'Bac Son Commune', N'bac_son', N'25456', N'20', 4),
    (N'06337', N'Tân Tri', N'Tan Tri', N'Xã Tân Tri', N'Tan Tri Commune', N'tan_tri', N'25463', N'20', 4),
    (N'06349', N'Hưng Vũ', N'Hung Vu', N'Xã Hưng Vũ', N'Hung Vu Commune', N'hung_vu', N'25474', N'20', 4),
    (N'06364', N'Vũ Lễ', N'Vu Le', N'Xã Vũ Lễ', N'Vu Le Commune', N'vu_le', N'25465', N'20', 4),
    (N'06367', N'Vũ Lăng', N'Vu Lang', N'Xã Vũ Lăng', N'Vu Lang Commune', N'vu_lang', N'25470', N'20', 4),
    (N'06376', N'Nhất Hoà', N'Nhat Hoa', N'Xã Nhất Hoà', N'Nhat Hoa Commune', N'nhat_hoa', N'25468', N'20', 4),
    (N'06385', N'Hữu Lũng', N'Huu Lung', N'Xã Hữu Lũng', N'Huu Lung Commune', N'huu_lung', N'25606', N'20', 4),
    (N'06391', N'Yên Bình', N'Yen Binh', N'Xã Yên Bình', N'Yen Binh Commune', N'yen_binh', N'25613', N'20', 4),
    (N'06400', N'Hữu Liên', N'Huu Lien', N'Xã Hữu Liên', N'Huu Lien Commune', N'huu_lien', N'25610', N'20', 4),
    (N'06415', N'Vân Nham', N'Van Nham', N'Xã Vân Nham', N'Van Nham Commune', N'van_nham', N'25619', N'20', 4),
    (N'06427', N'Cai Kinh', N'Cai Kinh', N'Xã Cai Kinh', N'Cai Kinh Commune', N'cai_kinh', N'25608', N'20', 4),
    (N'06436', N'Thiện Tân', N'Thien Tan', N'Xã Thiện Tân', N'Thien Tan Commune', N'thien_tan', N'25615', N'20', 4),
    (N'06445', N'Tân Thành', N'Tan Thanh', N'Xã Tân Thành', N'Tan Thanh Commune', N'tan_thanh', N'25629', N'20', 4),
    (N'06457', N'Tuấn Sơn', N'Tuan Son', N'Xã Tuấn Sơn', N'Tuan Son Commune', N'tuan_son', N'25632', N'20', 4),
    (N'06463', N'Chi Lăng', N'Chi Lang', N'Xã Chi Lăng', N'Chi Lang Commune', N'chi_lang', N'25715', N'20', 4),
    (N'06475', N'Bằng Mạc', N'Bang Mac', N'Xã Bằng Mạc', N'Bang Mac Commune', N'bang_mac', N'25711', N'20', 4),
    (N'06481', N'Chiến Thắng', N'Chien Thang', N'Xã Chiến Thắng', N'Chien Thang Commune', N'chien_thang', N'25725', N'20', 4),
    (N'06496', N'Nhân Lý', N'Nhan Ly', N'Xã Nhân Lý', N'Nhan Ly Commune', N'nhan_ly', N'25719', N'20', 4),
    (N'06505', N'Vạn Linh', N'Van Linh', N'Xã Vạn Linh', N'Van Linh Commune', N'van_linh', N'25712', N'20', 4),
    (N'06517', N'Quan Sơn', N'Quan Son', N'Xã Quan Sơn', N'Quan Son Commune', N'quan_son', N'25718', N'20', 4),
    (N'06526', N'Na Dương', N'Na Duong', N'Xã Na Dương', N'Na Duong Commune', N'na_duong', N'25827', N'20', 4),
    (N'06529', N'Lộc Bình', N'Loc Binh', N'Xã Lộc Bình', N'Loc Binh Commune', N'loc_binh', N'25806', N'20', 4),
    (N'06541', N'Mẫu Sơn', N'Mau Son', N'Xã Mẫu Sơn', N'Mau Son Commune', N'mau_son', N'25809', N'20', 4),
    (N'06565', N'Khuất Xá', N'Khuat Xa', N'Xã Khuất Xá', N'Khuat Xa Commune', N'khuat_xa', N'25831', N'20', 4),
    (N'06577', N'Thống Nhất', N'Thong Nhat', N'Xã Thống Nhất', N'Thong Nhat Commune', N'thong_nhat', N'25815', N'20', 4),
    (N'06601', N'Lợi Bác', N'Loi Bac', N'Xã Lợi Bác', N'Loi Bac Commune', N'loi_bac', N'25828', N'20', 4),
    (N'06607', N'Xuân Dương', N'Xuan Duong', N'Xã Xuân Dương', N'Xuan Duong Commune', N'xuan_duong', N'25821', N'20', 4),
    (N'06613', N'Đình Lập', N'Dinh Lap', N'Xã Đình Lập', N'Dinh Lap Commune', N'dinh_lap', N'25910', N'20', 4),
    (N'06616', N'Thái Bình', N'Thai Binh', N'Xã Thái Bình', N'Thai Binh Commune', N'thai_binh', N'25911', N'20', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'06625', N'Kiên Mộc', N'Kien Moc', N'Xã Kiên Mộc', N'Kien Moc Commune', N'kien_moc', N'25907', N'20', 4),
    (N'06637', N'Châu Sơn', N'Chau Son', N'Xã Châu Sơn', N'Chau Son Commune', N'chau_son', N'25917', N'20', 4),
    (N'06652', N'Hà Tu', N'Ha Tu', N'Phường Hà Tu', N'Ha Tu Ward', N'ha_tu', N'01114', N'22', 3),
    (N'06658', N'Cao Xanh', N'Cao Xanh', N'Phường Cao Xanh', N'Cao Xanh Ward', N'cao_xanh', N'01117', N'22', 3),
    (N'06661', N'Việt Hưng', N'Viet Hung', N'Phường Việt Hưng', N'Viet Hung Ward', N'viet_hung', N'01123', N'22', 3),
    (N'06673', N'Bãi Cháy', N'Bai Chay', N'Phường Bãi Cháy', N'Bai Chay Ward', N'bai_chay', N'01119', N'22', 3),
    (N'06676', N'Hà Lầm', N'Ha Lam', N'Phường Hà Lầm', N'Ha Lam Ward', N'ha_lam', N'01111', N'22', 3),
    (N'06685', N'Hồng Gai', N'Hong Gai', N'Phường Hồng Gai', N'Hong Gai Ward', N'hong_gai', N'01106', N'22', 3),
    (N'06688', N'Hạ Long', N'Ha Long', N'Phường Hạ Long', N'Ha Long Ward', N'ha_long', N'01139', N'22', 3),
    (N'06706', N'Tuần Châu', N'Tuan Chau', N'Phường Tuần Châu', N'Tuan Chau Ward', N'tuan_chau', N'01125', N'22', 3),
    (N'06709', N'Móng Cái 2', N'Mong Cai 2', N'Phường Móng Cái 2', N'Ward Mong Cai 2', N'mong_cai_2', N'01525', N'22', 3),
    (N'06712', N'Móng Cái 1', N'Mong Cai 1', N'Phường Móng Cái 1', N'Ward Mong Cai 1', N'mong_cai_1', N'01524', N'22', 3),
    (N'06724', N'Hải Sơn', N'Hai Son', N'Xã Hải Sơn', N'Hai Son Commune', N'hai_son', N'01513', N'22', 4),
    (N'06733', N'Hải Ninh', N'Hai Ninh', N'Xã Hải Ninh', N'Hai Ninh Commune', N'hai_ninh', N'01523', N'22', 4),
    (N'06736', N'Móng Cái 3', N'Mong Cai 3', N'Phường Móng Cái 3', N'Ward Mong Cai 3', N'mong_cai_3', N'01526', N'22', 3),
    (N'06757', N'Vĩnh Thực', N'Vinh Thuc', N'Xã Vĩnh Thực', N'Vinh Thuc Commune', N'vinh_thuc', N'01519', N'22', 4),
    (N'06760', N'Mông Dương', N'Mong Duong', N'Phường Mông Dương', N'Mong Duong Ward', N'mong_duong', N'01217', N'22', 3),
    (N'06778', N'Quang Hanh', N'Quang Hanh', N'Phường Quang Hanh', N'Quang Hanh Ward', N'quang_hanh', N'01219', N'22', 3),
    (N'06781', N'Cửa Ông', N'Cua Ong', N'Phường Cửa Ông', N'Cua Ong Ward', N'cua_ong', N'01214', N'22', 3),
    (N'06793', N'Cẩm Phả', N'Cam Pha', N'Phường Cẩm Phả', N'Cam Pha Ward', N'cam_pha', N'01222', N'22', 3),
    (N'06799', N'Hải Hoà', N'Hai Hoa', N'Xã Hải Hoà', N'Hai Hoa Commune', N'hai_hoa', N'01215', N'22', 4),
    (N'06811', N'Uông Bí', N'Uong Bi', N'Phường Uông Bí', N'Uong Bi Ward', N'uong_bi', N'02318', N'22', 3),
    (N'06820', N'Vàng Danh', N'Vang Danh', N'Phường Vàng Danh', N'Vang Danh Ward', N'vang_danh', N'02309', N'22', 3),
    (N'06832', N'Yên Tử', N'Yen Tu', N'Phường Yên Tử', N'Yen Tu Ward', N'yen_tu', N'02317', N'22', 3),
    (N'06838', N'Bình Liêu', N'Binh Lieu', N'Xã Bình Liêu', N'Binh Lieu Commune', N'binh_lieu', N'01706', N'22', 4),
    (N'06841', N'Hoành Mô', N'Hoanh Mo', N'Xã Hoành Mô', N'Hoanh Mo Commune', N'hoanh_mo', N'01709', N'22', 4),
    (N'06856', N'Lục Hồn', N'Luc Hon', N'Xã Lục Hồn', N'Luc Hon Commune', N'luc_hon', N'01711', N'22', 4),
    (N'06862', N'Tiên Yên', N'Tien Yen', N'Xã Tiên Yên', N'Tien Yen Commune', N'tien_yen', N'01906', N'22', 4),
    (N'06874', N'Điền Xá', N'Dien Xa', N'Xã Điền Xá', N'Dien Xa Commune', N'dien_xa', N'01914', N'22', 4),
    (N'06877', N'Đông Ngũ', N'Dong Ngu', N'Xã Đông Ngũ', N'Dong Ngu Commune', N'dong_ngu', N'01909', N'22', 4),
    (N'06886', N'Hải Lạng', N'Hai Lang', N'Xã Hải Lạng', N'Hai Lang Commune', N'hai_lang', N'01916', N'22', 4),
    (N'06895', N'Đầm Hà', N'Dam Ha', N'Xã Đầm Hà', N'Dam Ha Commune', N'dam_ha', N'01815', N'22', 4),
    (N'06913', N'Quảng Tân', N'Quang Tan', N'Xã Quảng Tân', N'Quang Tan Commune', N'quang_tan', N'01807', N'22', 4),
    (N'06922', N'Quảng Hà', N'Quang Ha', N'Xã Quảng Hà', N'Quang Ha Commune', N'quang_ha', N'01606', N'22', 4),
    (N'06931', N'Quảng Đức', N'Quang Duc', N'Xã Quảng Đức', N'Quang Duc Commune', N'quang_duc', N'01610', N'22', 4),
    (N'06946', N'Đường Hoa', N'Duong Hoa', N'Xã Đường Hoa', N'Duong Hoa Commune', N'duong_hoa', N'01612', N'22', 4),
    (N'06967', N'Cái Chiên', N'Cai Chien', N'Xã Cái Chiên', N'Cai Chien Commune', N'cai_chien', N'01621', N'22', 4),
    (N'06970', N'Ba Chẽ', N'Ba Che', N'Xã Ba Chẽ', N'Ba Che Commune', N'ba_che', N'02006', N'22', 4),
    (N'06979', N'Kỳ Thượng', N'Ky Thuong', N'Xã Kỳ Thượng', N'Ky Thuong Commune', N'ky_thuong', N'01133', N'22', 4),
    (N'06985', N'Lương Minh', N'Luong Minh', N'Xã Lương Minh', N'Luong Minh Commune', N'luong_minh', N'02010', N'22', 4),
    (N'06994', N'Vân Đồn', N'Van Don', N'Đặc khu Vân Đồn', N'Van Don Special administrative region', N'van_don', N'01318', N'22', 5),
    (N'07030', N'Hoành Bồ', N'Hoanh Bo', N'Phường Hoành Bồ', N'Hoanh Bo Ward', N'hoanh_bo', N'01126', N'22', 3),
    (N'07054', N'Quảng La', N'Quang La', N'Xã Quảng La', N'Quang La Commune', N'quang_la', N'01137', N'22', 4),
    (N'07060', N'Thống Nhất', N'Thong Nhat', N'Xã Thống Nhất', N'Thong Nhat Commune', N'thong_nhat', N'01130', N'22', 4),
    (N'07069', N'Mạo Khê', N'Mao Khe', N'Phường Mạo Khê', N'Mao Khe Ward', N'mao_khe', N'02411', N'22', 3),
    (N'07081', N'Bình Khê', N'Binh Khe', N'Phường Bình Khê', N'Binh Khe Ward', N'binh_khe', N'02418', N'22', 3),
    (N'07090', N'An Sinh', N'An Sinh', N'Phường An Sinh', N'An Sinh Ward', N'an_sinh', N'02419', N'22', 3),
    (N'07093', N'Đông Triều', N'Dong Trieu', N'Phường Đông Triều', N'Dong Trieu Ward', N'dong_trieu', N'02427', N'22', 3),
    (N'07114', N'Hoàng Quế', N'Hoang Que', N'Phường Hoàng Quế', N'Hoang Que Ward', N'hoang_que', N'02414', N'22', 3),
    (N'07132', N'Quảng Yên', N'Quang Yen', N'Phường Quảng Yên', N'Quang Yen Ward', N'quang_yen', N'02206', N'22', 3),
    (N'07135', N'Đông Mai', N'Dong Mai', N'Phường Đông Mai', N'Dong Mai Ward', N'dong_mai', N'02212', N'22', 3),
    (N'07147', N'Hiệp Hoà', N'Hiep Hoa', N'Phường Hiệp Hoà', N'Hiep Hoa Ward', N'hiep_hoa', N'02215', N'22', 3),
    (N'07168', N'Hà An', N'Ha An', N'Phường Hà An', N'Ha An Ward', N'ha_an', N'02207', N'22', 3),
    (N'07180', N'Liên Hoà', N'Lien Hoa', N'Phường Liên Hoà', N'Lien Hoa Ward', N'lien_hoa', N'02222', N'22', 3),
    (N'07183', N'Phong Cốc', N'Phong Coc', N'Phường Phong Cốc', N'Phong Coc Ward', N'phong_coc', N'02219', N'22', 3),
    (N'07192', N'Cô Tô', N'Co To', N'Đặc khu Cô Tô', N'Co To Special administrative region', N'co_to', N'01409', N'22', 5),
    (N'07210', N'Bắc Giang', N'Bac Giang', N'Phường Bắc Giang', N'Bac Giang Ward', N'bac_giang', N'26122', N'24', 3),
    (N'07228', N'Đa Mai', N'Da Mai', N'Phường Đa Mai', N'Da Mai Ward', N'da_mai', N'26113', N'24', 3),
    (N'07246', N'Xuân Lương', N'Xuan Luong', N'Xã Xuân Lương', N'Xuan Luong Commune', N'xuan_luong', N'26713', N'24', 4),
    (N'07264', N'Tam Tiến', N'Tam Tien', N'Xã Tam Tiến', N'Tam Tien Commune', N'tam_tien', N'26714', N'24', 4),
    (N'07282', N'Đồng Kỳ', N'Dong Ky', N'Xã Đồng Kỳ', N'Dong Ky Commune', N'dong_ky', N'26724', N'24', 4),
    (N'07288', N'Yên Thế', N'Yen The', N'Xã Yên Thế', N'Yen The Commune', N'yen_the', N'26727', N'24', 4),
    (N'07294', N'Bố Hạ', N'Bo Ha', N'Phường Bố Hạ', N'Bo Ha Ward', N'bo_ha', N'26723', N'24', 3),
    (N'07306', N'Nhã Nam', N'Nha Nam', N'Xã Nhã Nam', N'Nha Nam Commune', N'nha_nam', N'26811', N'24', 4),
    (N'07330', N'Phúc Hoà', N'Phuc Hoa', N'Xã Phúc Hoà', N'Phuc Hoa Commune', N'phuc_hoa', N'26809', N'24', 4),
    (N'07333', N'Quang Trung', N'Quang Trung', N'Xã Quang Trung', N'Quang Trung Commune', N'quang_trung', N'26813', N'24', 4),
    (N'07339', N'Tân Yên', N'Tan Yen', N'Xã Tân Yên', N'Tan Yen Commune', N'tan_yen', N'26830', N'24', 4),
    (N'07351', N'Ngọc Thiện', N'Ngoc Thien', N'Xã Ngọc Thiện', N'Ngoc Thien Commune', N'ngoc_thien', N'26825', N'24', 4),
    (N'07375', N'Lạng Giang', N'Lang Giang', N'Phường Lạng Giang', N'Lang Giang Ward', N'lang_giang', N'26629', N'24', 3),
    (N'07381', N'Tiên Lục', N'Tien Luc', N'Xã Tiên Lục', N'Tien Luc Commune', N'tien_luc', N'26618', N'24', 4),
    (N'07399', N'Kép', N'Kep', N'Phường Kép', N'Kep Ward', N'kep', N'26610', N'24', 3),
    (N'07420', N'Mỹ Thái', N'My Thai', N'Xã Mỹ Thái', N'My Thai Commune', N'my_thai', N'26622', N'24', 4),
    (N'07432', N'Tân Dĩnh', N'Tan Dinh', N'Xã Tân Dĩnh', N'Tan Dinh Commune', N'tan_dinh', N'26626', N'24', 4),
    (N'07444', N'Lục Nam', N'Luc Nam', N'Phường Lục Nam', N'Luc Nam Ward', N'luc_nam', N'26333', N'24', 3),
    (N'07450', N'Đông Phú', N'Dong Phu', N'Xã Đông Phú', N'Dong Phu Commune', N'dong_phu', N'26310', N'24', 4),
    (N'07462', N'Bảo Đài', N'Bao Dai', N'Xã Bảo Đài', N'Bao Dai Commune', N'bao_dai', N'26313', N'24', 4),
    (N'07486', N'Nghĩa Phương', N'Nghia Phuong', N'Xã Nghĩa Phương', N'Nghia Phuong Commune', N'nghia_phuong', N'26327', N'24', 4),
    (N'07489', N'Trường Sơn', N'Truong Son', N'Xã Trường Sơn', N'Truong Son Commune', N'truong_son', N'26330', N'24', 4),
    (N'07492', N'Lục Sơn', N'Luc Son', N'Xã Lục Sơn', N'Luc Son Commune', N'luc_son', N'26332', N'24', 4),
    (N'07498', N'Bắc Lũng', N'Bac Lung', N'Xã Bắc Lũng', N'Bac Lung Commune', N'bac_lung', N'26322', N'24', 4),
    (N'07519', N'Cẩm Lý', N'Cam Ly', N'Xã Cẩm Lý', N'Cam Ly Commune', N'cam_ly', N'26321', N'24', 4),
    (N'07525', N'Chũ', N'Chu', N'Phường Chũ', N'Chu Ward', N'chu', N'26506', N'24', 3),
    (N'07531', N'Tân Sơn', N'Tan Son', N'Xã Tân Sơn', N'Tan Son Commune', N'tan_son', N'26517', N'24', 4),
    (N'07534', N'Sa Lý', N'Sa Ly', N'Xã Sa Lý', N'Sa Ly Commune', N'sa_ly', N'26514', N'24', 4),
    (N'07537', N'Biên Sơn', N'Bien Son', N'Xã Biên Sơn', N'Bien Son Commune', N'bien_son', N'26521', N'24', 4),
    (N'07543', N'Sơn Hải', N'Son Hai', N'Xã Sơn Hải', N'Son Hai Commune', N'son_hai', N'26519', N'24', 4),
    (N'07552', N'Kiên Lao', N'Kien Lao', N'Xã Kiên Lao', N'Kien Lao Commune', N'kien_lao', N'26526', N'24', 4),
    (N'07573', N'Biển Động', N'Bien Dong', N'Xã Biển Động', N'Bien Dong Commune', N'bien_dong', N'26512', N'24', 4),
    (N'07582', N'Lục Ngạn', N'Luc Ngan', N'Xã Lục Ngạn', N'Luc Ngan Commune', N'luc_ngan', N'26536', N'24', 4),
    (N'07594', N'Đèo Gia', N'Deo Gia', N'Xã Đèo Gia', N'Deo Gia Commune', N'deo_gia', N'26534', N'24', 4),
    (N'07603', N'Nam Dương', N'Nam Duong', N'Xã Nam Dương', N'Nam Duong Commune', N'nam_duong', N'26529', N'24', 4),
    (N'07612', N'Phượng Sơn', N'Phuong Son', N'Phường Phượng Sơn', N'Phuong Son Ward', N'phuong_son', N'26531', N'24', 3),
    (N'07615', N'Sơn Động', N'Son Dong', N'Xã Sơn Động', N'Son Dong Commune', N'son_dong', N'26429', N'24', 4),
    (N'07616', N'Tây Yên Tử', N'Tay Yen Tu', N'Xã Tây Yên Tử', N'Tay Yen Tu Commune', N'tay_yen_tu', N'26427', N'24', 4),
    (N'07621', N'Vân Sơn', N'Van Son', N'Xã Vân Sơn', N'Van Son Commune', N'van_son', N'26410', N'24', 4),
    (N'07627', N'Đại Sơn', N'Dai Son', N'Xã Đại Sơn', N'Dai Son Commune', N'dai_son', N'26414', N'24', 4),
    (N'07642', N'Yên Định', N'Yen Dinh', N'Xã Yên Định', N'Yen Dinh Commune', N'yen_dinh', N'26418', N'24', 4),
    (N'07654', N'An Lạc', N'An Lac', N'Xã An Lạc', N'An Lac Commune', N'an_lac', N'26421', N'24', 4),
    (N'07663', N'Tuấn Đạo', N'Tuan Dao', N'Xã Tuấn Đạo', N'Tuan Dao Commune', N'tuan_dao', N'26425', N'24', 4),
    (N'07672', N'Dương Hưu', N'Duong Huu', N'Xã Dương Hưu', N'Duong Huu Commune', N'duong_huu', N'26422', N'24', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'07681', N'Yên Dũng', N'Yen Dung', N'Phường Yên Dũng', N'Yen Dung Ward', N'yen_dung', N'26227', N'24', 3),
    (N'07682', N'Tân An', N'Tan An', N'Phường Tân An', N'Tan An Ward', N'tan_an', N'26215', N'24', 3),
    (N'07696', N'Tiền Phong', N'Tien Phong', N'Phường Tiền Phong', N'Tien Phong Ward', N'tien_phong', N'26219', N'24', 3),
    (N'07699', N'Tân Tiến', N'Tan Tien', N'Phường Tân Tiến', N'Tan Tien Ward', N'tan_tien', N'26117', N'24', 3),
    (N'07735', N'Đồng Việt', N'Dong Viet', N'Xã Đồng Việt', N'Dong Viet Commune', N'dong_viet', N'26226', N'24', 4),
    (N'07738', N'Cảnh Thuỵ', N'Canh Thuy', N'Phường Cảnh Thuỵ', N'Canh Thuy Ward', N'canh_thuy', N'26207', N'24', 3),
    (N'07774', N'Tự Lạn', N'Tu Lan', N'Phường Tự Lạn', N'Tu Lan Ward', N'tu_lan', N'26162', N'24', 3),
    (N'07777', N'Việt Yên', N'Viet Yen', N'Phường Việt Yên', N'Viet Yen Ward', N'viet_yen', N'26175', N'24', 3),
    (N'07795', N'Nếnh', N'Nenh', N'Phường Nếnh', N'Nenh Ward', N'nenh', N'26169', N'24', 3),
    (N'07798', N'Vân Hà', N'Van Ha', N'Phường Vân Hà', N'Van Ha Ward', N'van_ha', N'26166', N'24', 3),
    (N'07822', N'Hoàng Vân', N'Hoang Van', N'Xã Hoàng Vân', N'Hoang Van Commune', N'hoang_van', N'26912', N'24', 4),
    (N'07840', N'Hiệp Hoà', N'Hiep Hoa', N'Phường Hiệp Hoà', N'Hiep Hoa Ward', N'hiep_hoa', N'26932', N'24', 3),
    (N'07864', N'Hợp Thịnh', N'Hop Thinh', N'Xã Hợp Thịnh', N'Hop Thinh Commune', N'hop_thinh', N'26920', N'24', 4),
    (N'07870', N'Xuân Cẩm', N'Xuan Cam', N'Xã Xuân Cẩm', N'Xuan Cam Commune', N'xuan_cam', N'26924', N'24', 4),
    (N'07894', N'Nông Trang', N'Nong Trang', N'Phường Nông Trang', N'Nong Trang Ward', N'nong_trang', N'35120', N'25', 3),
    (N'07900', N'Việt Trì', N'Viet Tri', N'Phường Việt Trì', N'Viet Tri Ward', N'viet_tri', N'35129', N'25', 3),
    (N'07909', N'Thanh Miếu', N'Thanh Mieu', N'Phường Thanh Miếu', N'Thanh Mieu Ward', N'thanh_mieu', N'35107', N'25', 3),
    (N'07918', N'Vân Phú', N'Van Phu', N'Phường Vân Phú', N'Van Phu Ward', N'van_phu', N'35118', N'25', 3),
    (N'07942', N'Phú Thọ', N'Phu Tho', N'Phường Phú Thọ', N'Phu Tho Ward', N'phu_tho', N'35916', N'25', 3),
    (N'07948', N'Âu Cơ', N'Au Co', N'Phường Âu Cơ', N'Au Co Ward', N'au_co', N'35906', N'25', 3),
    (N'07954', N'Phong Châu', N'Phong Chau', N'Phường Phong Châu', N'Phong Chau Ward', N'phong_chau', N'35907', N'25', 3),
    (N'07969', N'Đoan Hùng', N'Doan Hung', N'Xã Đoan Hùng', N'Doan Hung Commune', N'doan_hung', N'35306', N'25', 4),
    (N'07996', N'Bằng Luân', N'Bang Luan', N'Xã Bằng Luân', N'Bang Luan Commune', N'bang_luan', N'35313', N'25', 4),
    (N'07999', N'Chí Đám', N'Chi Dam', N'Xã Chí Đám', N'Chi Dam Commune', N'chi_dam', N'35308', N'25', 4),
    (N'08023', N'Tây Cốc', N'Tay Coc', N'Xã Tây Cốc', N'Tay Coc Commune', N'tay_coc', N'35319', N'25', 4),
    (N'08038', N'Chân Mộng', N'Chan Mong', N'Xã Chân Mộng', N'Chan Mong Commune', N'chan_mong', N'35331', N'25', 4),
    (N'08053', N'Hạ Hoà', N'Ha Hoa', N'Xã Hạ Hoà', N'Ha Hoa Commune', N'ha_hoa', N'35406', N'25', 4),
    (N'08071', N'Đan Thượng', N'Dan Thuong', N'Xã Đan Thượng', N'Dan Thuong Commune', N'dan_thuong', N'35414', N'25', 4),
    (N'08110', N'Hiền Lương', N'Hien Luong', N'Xã Hiền Lương', N'Hien Luong Commune', N'hien_luong', N'35420', N'25', 4),
    (N'08113', N'Yên Kỳ', N'Yen Ky', N'Xã Yên Kỳ', N'Yen Ky Commune', N'yen_ky', N'35436', N'25', 4),
    (N'08134', N'Văn Lang', N'Van Lang', N'Xã Văn Lang', N'Van Lang Commune', N'van_lang', N'35426', N'25', 4),
    (N'08143', N'Vĩnh Chân', N'Vinh Chan', N'Xã Vĩnh Chân', N'Vinh Chan Commune', N'vinh_chan', N'35429', N'25', 4),
    (N'08152', N'Thanh Ba', N'Thanh Ba', N'Xã Thanh Ba', N'Thanh Ba Commune', N'thanh_ba', N'35706', N'25', 4),
    (N'08173', N'Quảng Yên', N'Quang Yen', N'Xã Quảng Yên', N'Quang Yen Commune', N'quang_yen', N'35707', N'25', 4),
    (N'08203', N'Hoàng Cương', N'Hoang Cuong', N'Xã Hoàng Cương', N'Hoang Cuong Commune', N'hoang_cuong', N'35720', N'25', 4),
    (N'08209', N'Đông Thành', N'Dong Thanh', N'Xã Đông Thành', N'Dong Thanh Commune', N'dong_thanh', N'35727', N'25', 4),
    (N'08218', N'Chí Tiên', N'Chi Tien', N'Xã Chí Tiên', N'Chi Tien Commune', N'chi_tien', N'35721', N'25', 4),
    (N'08227', N'Liên Minh', N'Lien Minh', N'Xã Liên Minh', N'Lien Minh Commune', N'lien_minh', N'35733', N'25', 4),
    (N'08230', N'Phù Ninh', N'Phu Ninh', N'Xã Phù Ninh', N'Phu Ninh Commune', N'phu_ninh', N'35220', N'25', 4),
    (N'08236', N'Phú Mỹ', N'Phu My', N'Xã Phú Mỹ', N'Phu My Commune', N'phu_my', N'35214', N'25', 4),
    (N'08245', N'Trạm Thản', N'Tram Than', N'Xã Trạm Thản', N'Tram Than Commune', N'tram_than', N'35216', N'25', 4),
    (N'08254', N'Dân Chủ', N'Dan Chu', N'Xã Dân Chủ', N'Dan Chu Commune', N'dan_chu', N'35225', N'25', 4),
    (N'08275', N'Bình Phú', N'Binh Phu', N'Xã Bình Phú', N'Binh Phu Commune', N'binh_phu', N'35222', N'25', 4),
    (N'08290', N'Yên Lập', N'Yen Lap', N'Xã Yên Lập', N'Yen Lap Commune', N'yen_lap', N'35506', N'25', 4),
    (N'08296', N'Sơn Lương', N'Son Luong', N'Xã Sơn Lương', N'Son Luong Commune', N'son_luong', N'35523', N'25', 4),
    (N'08305', N'Xuân Viên', N'Xuan Vien', N'Xã Xuân Viên', N'Xuan Vien Commune', N'xuan_vien', N'35509', N'25', 4),
    (N'08311', N'Trung Sơn', N'Trung Son', N'Xã Trung Sơn', N'Trung Son Commune', N'trung_son', N'35514', N'25', 4),
    (N'08323', N'Thượng Long', N'Thuong Long', N'Xã Thượng Long', N'Thuong Long Commune', N'thuong_long', N'35516', N'25', 4),
    (N'08338', N'Minh Hoà', N'Minh Hoa', N'Xã Minh Hoà', N'Minh Hoa Commune', N'minh_hoa', N'35521', N'25', 4),
    (N'08341', N'Cẩm Khê', N'Cam Khe', N'Xã Cẩm Khê', N'Cam Khe Commune', N'cam_khe', N'35606', N'25', 4),
    (N'08344', N'Tiên Lương', N'Tien Luong', N'Xã Tiên Lương', N'Tien Luong Commune', N'tien_luong', N'35614', N'25', 4),
    (N'08377', N'Vân Bán', N'Van Ban', N'Xã Vân Bán', N'Van Ban Commune', N'van_ban', N'35618', N'25', 4),
    (N'08398', N'Phú Khê', N'Phu Khe', N'Xã Phú Khê', N'Phu Khe Commune', N'phu_khe', N'35623', N'25', 4),
    (N'08416', N'Hùng Việt', N'Hung Viet', N'Xã Hùng Việt', N'Hung Viet Commune', N'hung_viet', N'35632', N'25', 4),
    (N'08431', N'Đồng Lương', N'Dong Luong', N'Xã Đồng Lương', N'Dong Luong Commune', N'dong_luong', N'35630', N'25', 4),
    (N'08434', N'Tam Nông', N'Tam Nong', N'Xã Tam Nông', N'Tam Nong Commune', N'tam_nong', N'35976', N'25', 4),
    (N'08443', N'Hiền Quan', N'Hien Quan', N'Xã Hiền Quan', N'Hien Quan Commune', N'hien_quan', N'35962', N'25', 4),
    (N'08467', N'Vạn Xuân', N'Van Xuan', N'Xã Vạn Xuân', N'Van Xuan Commune', N'van_xuan', N'35958', N'25', 4),
    (N'08479', N'Thọ Văn', N'Tho Van', N'Xã Thọ Văn', N'Tho Van Commune', N'tho_van', N'35971', N'25', 4),
    (N'08494', N'Lâm Thao', N'Lam Thao', N'Xã Lâm Thao', N'Lam Thao Commune', N'lam_thao', N'35256', N'25', 4),
    (N'08500', N'Xuân Lũng', N'Xuan Lung', N'Xã Xuân Lũng', N'Xuan Lung Commune', N'xuan_lung', N'35260', N'25', 4),
    (N'08515', N'Hy Cương', N'Hy Cuong', N'Xã Hy Cương', N'Hy Cuong Commune', N'hy_cuong', N'35114', N'25', 4),
    (N'08521', N'Phùng Nguyên', N'Phung Nguyen', N'Xã Phùng Nguyên', N'Phung Nguyen Commune', N'phung_nguyen', N'35262', N'25', 4),
    (N'08527', N'Bản Nguyên', N'Ban Nguyen', N'Xã Bản Nguyên', N'Ban Nguyen Commune', N'ban_nguyen', N'35266', N'25', 4),
    (N'08542', N'Thanh Sơn', N'Thanh Son', N'Xã Thanh Sơn', N'Thanh Son Commune', N'thanh_son', N'35806', N'25', 4),
    (N'08545', N'Thu Cúc', N'Thu Cuc', N'Xã Thu Cúc', N'Thu Cuc Commune', N'thu_cuc', N'35559', N'25', 4),
    (N'08560', N'Lai Đồng', N'Lai Dong', N'Xã Lai Đồng', N'Lai Dong Commune', N'lai_dong', N'35561', N'25', 4),
    (N'08566', N'Tân Sơn', N'Tan Son', N'Xã Tân Sơn', N'Tan Son Commune', N'tan_son', N'35573', N'25', 4),
    (N'08584', N'Võ Miếu', N'Vo Mieu', N'Xã Võ Miếu', N'Vo Mieu Commune', N'vo_mieu', N'35810', N'25', 4),
    (N'08590', N'Xuân Đài', N'Xuan Dai', N'Xã Xuân Đài', N'Xuan Dai Commune', N'xuan_dai', N'35564', N'25', 4),
    (N'08593', N'Minh Đài', N'Minh Dai', N'Xã Minh Đài', N'Minh Dai Commune', N'minh_dai', N'35571', N'25', 4),
    (N'08611', N'Văn Miếu', N'Van Mieu', N'Xã Văn Miếu', N'Van Mieu Commune', N'van_mieu', N'35812', N'25', 4),
    (N'08614', N'Cự Đồng', N'Cu Dong', N'Xã Cự Đồng', N'Cu Dong Commune', N'cu_dong', N'35825', N'25', 4),
    (N'08620', N'Long Cốc', N'Long Coc', N'Xã Long Cốc', N'Long Coc Commune', N'long_coc', N'35569', N'25', 4),
    (N'08632', N'Hương Cần', N'Huong Can', N'Xã Hương Cần', N'Huong Can Commune', N'huong_can', N'35823', N'25', 4),
    (N'08635', N'Khả Cửu', N'Kha Cuu', N'Xã Khả Cửu', N'Kha Cuu Commune', N'kha_cuu', N'35814', N'25', 4),
    (N'08656', N'Yên Sơn', N'Yen Son', N'Xã Yên Sơn', N'Yen Son Commune', N'yen_son', N'35819', N'25', 4),
    (N'08662', N'Đào Xá', N'Dao Xa', N'Xã Đào Xá', N'Dao Xa Commune', N'dao_xa', N'35860', N'25', 4),
    (N'08674', N'Thanh Thuỷ', N'Thanh Thuy', N'Xã Thanh Thuỷ', N'Thanh Thuy Commune', N'thanh_thuy', N'35856', N'25', 4),
    (N'08686', N'Tu Vũ', N'Tu Vu', N'Xã Tu Vũ', N'Tu Vu Commune', N'tu_vu', N'35867', N'25', 4),
    (N'08707', N'Vĩnh Yên', N'Vinh Yen', N'Phường Vĩnh Yên', N'Vinh Yen Ward', N'vinh_yen', N'15116', N'25', 3),
    (N'08716', N'Vĩnh Phúc', N'Vinh Phuc', N'Phường Vĩnh Phúc', N'Vinh Phuc Ward', N'vinh_phuc', N'15115', N'25', 3),
    (N'08740', N'Phúc Yên', N'Phuc Yen', N'Phường Phúc Yên', N'Phuc Yen Ward', N'phuc_yen', N'15916', N'25', 3),
    (N'08746', N'Xuân Hoà', N'Xuan Hoa', N'Phường Xuân Hoà', N'Xuan Hoa Ward', N'xuan_hoa', N'15910', N'25', 3),
    (N'08761', N'Lập Thạch', N'Lap Thach', N'Xã Lập Thạch', N'Lap Thach Commune', N'lap_thach', N'15406', N'25', 4),
    (N'08770', N'Hợp Lý', N'Hop Ly', N'Xã Hợp Lý', N'Hop Ly Commune', N'hop_ly', N'15414', N'25', 4),
    (N'08773', N'Yên Lãng', N'Yen Lang', N'Xã Yên Lãng', N'Yen Lang Commune', N'yen_lang', N'15524', N'25', 4),
    (N'08782', N'Hải Lựu', N'Hai Luu', N'Xã Hải Lựu', N'Hai Luu Commune', N'hai_luu', N'15512', N'25', 4),
    (N'08788', N'Thái Hoà', N'Thai Hoa', N'Xã Thái Hoà', N'Thai Hoa Commune', N'thai_hoa', N'15412', N'25', 4),
    (N'08812', N'Liên Hoà', N'Lien Hoa', N'Xã Liên Hoà', N'Lien Hoa Commune', N'lien_hoa', N'15409', N'25', 4),
    (N'08824', N'Tam Sơn', N'Tam Son', N'Xã Tam Sơn', N'Tam Son Commune', N'tam_son', N'15506', N'25', 4),
    (N'08842', N'Tiên Lữ', N'Tien Lu', N'Xã Tiên Lữ', N'Tien Lu Commune', N'tien_lu', N'15424', N'25', 4),
    (N'08848', N'Sông Lô', N'Song Lo', N'Xã Sông Lô', N'Song Lo Commune', N'song_lo', N'15523', N'25', 4),
    (N'08866', N'Sơn Đông', N'Son Dong', N'Xã Sơn Đông', N'Son Dong Commune', N'son_dong', N'15421', N'25', 4),
    (N'08869', N'Tam Dương', N'Tam Duong', N'Xã Tam Dương', N'Tam Duong Commune', N'tam_duong', N'15219', N'25', 4),
    (N'08872', N'Tam Dương Bắc', N'Tam Duong Bac', N'Xã Tam Dương Bắc', N'Tam Duong Bac Commune', N'tam_duong_bac', N'15221', N'25', 4),
    (N'08896', N'Hoàng An', N'Hoang An', N'Xã Hoàng An', N'Hoang An Commune', N'hoang_an', N'15220', N'25', 4),
    (N'08905', N'Hội Thịnh', N'Hoi Thinh', N'Xã Hội Thịnh', N'Hoi Thinh Commune', N'hoi_thinh', N'15214', N'25', 4),
    (N'08911', N'Tam Đảo', N'Tam Dao', N'Xã Tam Đảo', N'Tam Dao Commune', N'tam_dao', N'15313', N'25', 4),
    (N'08914', N'Đạo Trù', N'Dao Tru', N'Xã Đạo Trù', N'Dao Tru Commune', N'dao_tru', N'15309', N'25', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'08923', N'Đại Đình', N'Dai Dinh', N'Xã Đại Đình', N'Dai Dinh Commune', N'dai_dinh', N'15308', N'25', 4),
    (N'08935', N'Bình Nguyên', N'Binh Nguyen', N'Xã Bình Nguyên', N'Binh Nguyen Commune', N'binh_nguyen', N'15820', N'25', 4),
    (N'08944', N'Bình Tuyền', N'Binh Tuyen', N'Xã Bình Tuyền', N'Binh Tuyen Commune', N'binh_tuyen', N'15822', N'25', 4),
    (N'08950', N'Bình Xuyên', N'Binh Xuyen', N'Xã Bình Xuyên', N'Binh Xuyen Commune', N'binh_xuyen', N'15819', N'25', 4),
    (N'08971', N'Xuân Lãng', N'Xuan Lang', N'Xã Xuân Lãng', N'Xuan Lang Commune', N'xuan_lang', N'15821', N'25', 4),
    (N'08974', N'Quang Minh', N'Quang Minh', N'Xã Quang Minh', N'Quang Minh Commune', N'quang_minh', N'12907', N'01', 4),
    (N'08980', N'Yên Lãng', N'Yen Lang', N'Xã Yên Lãng', N'Yen Lang Commune', N'yen_lang', N'12924', N'01', 4),
    (N'08995', N'Tiến Thắng', N'Tien Thang', N'Xã Tiến Thắng', N'Tien Thang Commune', N'tien_thang', N'12912', N'01', 4),
    (N'09022', N'Mê Linh', N'Me Linh', N'Xã Mê Linh', N'Me Linh Commune', N'me_linh', N'12923', N'01', 4),
    (N'09025', N'Yên Lạc', N'Yen Lac', N'Xã Yên Lạc', N'Yen Lac Commune', N'yen_lac', N'15706', N'25', 4),
    (N'09040', N'Tề Lỗ', N'Te Lo', N'Xã Tề Lỗ', N'Te Lo Commune', N'te_lo', N'15711', N'25', 4),
    (N'09043', N'Tam Hồng', N'Tam Hong', N'Xã Tam Hồng', N'Tam Hong Commune', N'tam_hong', N'15712', N'25', 4),
    (N'09052', N'Nguyệt Đức', N'Nguyet Duc', N'Xã Nguyệt Đức', N'Nguyet Duc Commune', N'nguyet_duc', N'15722', N'25', 4),
    (N'09064', N'Liên Châu', N'Lien Chau', N'Xã Liên Châu', N'Lien Chau Commune', N'lien_chau', N'15715', N'25', 4),
    (N'09076', N'Vĩnh Tường', N'Vinh Tuong', N'Xã Vĩnh Tường', N'Vinh Tuong Commune', N'vinh_tuong', N'15606', N'25', 4),
    (N'09079', N'Vĩnh An', N'Vinh An', N'Xã Vĩnh An', N'Vinh An Commune', N'vinh_an', N'15636', N'25', 4),
    (N'09100', N'Vĩnh Hưng', N'Vinh Hung', N'Xã Vĩnh Hưng', N'Vinh Hung Commune', N'vinh_hung', N'15635', N'25', 4),
    (N'09106', N'Vĩnh Thành', N'Vinh Thanh', N'Xã Vĩnh Thành', N'Vinh Thanh Commune', N'vinh_thanh', N'15637', N'25', 4),
    (N'09112', N'Thổ Tang', N'Tho Tang', N'Xã Thổ Tang', N'Tho Tang Commune', N'tho_tang', N'15612', N'25', 4),
    (N'09154', N'Vĩnh Phú', N'Vinh Phu', N'Xã Vĩnh Phú', N'Vinh Phu Commune', N'vinh_phu', N'15631', N'25', 4),
    (N'09169', N'Vũ Ninh', N'Vu Ninh', N'Phường Vũ Ninh', N'Vu Ninh Ward', N'vu_ninh', N'16111', N'24', 3),
    (N'09187', N'Kinh Bắc', N'Kinh Bac', N'Phường Kinh Bắc', N'Kinh Bac Ward', N'kinh_bac', N'16114', N'24', 3),
    (N'09190', N'Võ Cường', N'Vo Cuong', N'Phường Võ Cường', N'Vo Cuong Ward', N'vo_cuong', N'16118', N'24', 3),
    (N'09193', N'Yên Phong', N'Yen Phong', N'Phường Yên Phong', N'Yen Phong Ward', N'yen_phong', N'16220', N'24', 3),
    (N'09202', N'Tam Giang', N'Tam Giang', N'Xã Tam Giang', N'Tam Giang Commune', N'tam_giang', N'16215', N'24', 4),
    (N'09205', N'Yên Trung', N'Yen Trung', N'Xã Yên Trung', N'Yen Trung Commune', N'yen_trung', N'16213', N'24', 4),
    (N'09208', N'Tam Đa', N'Tam Da', N'Xã Tam Đa', N'Tam Da Commune', N'tam_da', N'16211', N'24', 4),
    (N'09238', N'Văn Môn', N'Van Mon', N'Xã Văn Môn', N'Van Mon Commune', N'van_mon', N'16218', N'24', 4),
    (N'09247', N'Quế Võ', N'Que Vo', N'Phường Quế Võ', N'Que Vo Ward', N'que_vo', N'16827', N'24', 3),
    (N'09253', N'Nhân Hoà', N'Nhan Hoa', N'Phường Nhân Hoà', N'Nhan Hoa Ward', N'nhan_hoa', N'16811', N'24', 3),
    (N'09265', N'Phương Liễu', N'Phuong Lieu', N'Phường Phương Liễu', N'Phuong Lieu Ward', N'phuong_lieu', N'16814', N'24', 3),
    (N'09286', N'Nam Sơn', N'Nam Son', N'Phường Nam Sơn', N'Nam Son Ward', N'nam_son', N'16121', N'24', 3),
    (N'09292', N'Phù Lãng', N'Phu Lang', N'Phường Phù Lãng', N'Phu Lang Ward', N'phu_lang', N'16826', N'24', 3),
    (N'09295', N'Bồng Lai', N'Bong Lai', N'Phường Bồng Lai', N'Bong Lai Ward', N'bong_lai', N'16820', N'24', 3),
    (N'09301', N'Đào Viên', N'Dao Vien', N'Phường Đào Viên', N'Dao Vien Ward', N'dao_vien', N'16822', N'24', 3),
    (N'09313', N'Chi Lăng', N'Chi Lang', N'Phường Chi Lăng', N'Chi Lang Ward', N'chi_lang', N'16819', N'24', 3),
    (N'09319', N'Tiên Du', N'Tien Du', N'Phường Tiên Du', N'Tien Du Ward', N'tien_du', N'16420', N'24', 3),
    (N'09325', N'Hạp Lĩnh', N'Hap Linh', N'Phường Hạp Lĩnh', N'Hap Linh Ward', N'hap_linh', N'16120', N'24', 3),
    (N'09334', N'Liên Bão', N'Lien Bao', N'Xã Liên Bão', N'Lien Bao Commune', N'lien_bao', N'16419', N'24', 4),
    (N'09340', N'Đại Đồng', N'Dai Dong', N'Xã Đại Đồng', N'Dai Dong Commune', N'dai_dong', N'16410', N'24', 4),
    (N'09343', N'Tân Chi', N'Tan Chi', N'Xã Tân Chi', N'Tan Chi Commune', N'tan_chi', N'16416', N'24', 4),
    (N'09349', N'Phật Tích', N'Phat Tich', N'Xã Phật Tích', N'Phat Tich Commune', N'phat_tich', N'16413', N'24', 4),
    (N'09367', N'Từ Sơn', N'Tu Son', N'Phường Từ Sơn', N'Tu Son Ward', N'tu_son', N'16318', N'24', 3),
    (N'09370', N'Tam Sơn', N'Tam Son', N'Phường Tam Sơn', N'Tam Son Ward', N'tam_son', N'16309', N'24', 3),
    (N'09379', N'Phù Khê', N'Phu Khe', N'Phường Phù Khê', N'Phu Khe Ward', N'phu_khe', N'16312', N'24', 3),
    (N'09385', N'Đồng Nguyên', N'Dong Nguyen', N'Phường Đồng Nguyên', N'Dong Nguyen Ward', N'dong_nguyen', N'16307', N'24', 3),
    (N'09400', N'Thuận Thành', N'Thuan Thanh', N'Phường Thuận Thành', N'Thuan Thanh Ward', N'thuan_thanh', N'16524', N'24', 3),
    (N'09409', N'Mão Điền', N'Mao Dien', N'Phường Mão Điền', N'Mao Dien Ward', N'mao_dien', N'16522', N'24', 3),
    (N'09427', N'Trí Quả', N'Tri Qua', N'Phường Trí Quả', N'Tri Qua Ward', N'tri_qua', N'16510', N'24', 3),
    (N'09430', N'Trạm Lộ', N'Tram Lo', N'Phường Trạm Lộ', N'Tram Lo Ward', N'tram_lo', N'16520', N'24', 3),
    (N'09433', N'Song Liễu', N'Song Lieu', N'Phường Song Liễu', N'Song Lieu Ward', N'song_lieu', N'16514', N'24', 3),
    (N'09445', N'Ninh Xá', N'Ninh Xa', N'Phường Ninh Xá', N'Ninh Xa Ward', N'ninh_xa', N'16518', N'24', 3),
    (N'09454', N'Gia Bình', N'Gia Binh', N'Phường Gia Bình', N'Gia Binh Ward', N'gia_binh', N'16706', N'24', 3),
    (N'09466', N'Cao Đức', N'Cao Duc', N'Xã Cao Đức', N'Cao Duc Commune', N'cao_duc', N'16710', N'24', 4),
    (N'09469', N'Đại Lai', N'Dai Lai', N'Xã Đại Lai', N'Dai Lai Commune', N'dai_lai', N'16713', N'24', 4),
    (N'09475', N'Nhân Thắng', N'Nhan Thang', N'Phường Nhân Thắng', N'Nhan Thang Ward', N'nhan_thang', N'16708', N'24', 3),
    (N'09487', N'Đông Cứu', N'Dong Cuu', N'Xã Đông Cứu', N'Dong Cuu Commune', N'dong_cuu', N'16717', N'24', 4),
    (N'09496', N'Lương Tài', N'Luong Tai', N'Phường Lương Tài', N'Luong Tai Ward', N'luong_tai', N'16620', N'24', 3),
    (N'09499', N'Trung Kênh', N'Trung Kenh', N'Xã Trung Kênh', N'Trung Kenh Commune', N'trung_kenh', N'16611', N'24', 4),
    (N'09523', N'Trung Chính', N'Trung Chinh', N'Xã Trung Chính', N'Trung Chinh Commune', N'trung_chinh', N'16607', N'24', 4),
    (N'09529', N'Lâm Thao', N'Lam Thao', N'Xã Lâm Thao', N'Lam Thao Commune', N'lam_thao', N'16618', N'24', 4),
    (N'09552', N'Kiến Hưng', N'Kien Hung', N'Phường Kiến Hưng', N'Kien Hung Ward', N'kien_hung', N'12121', N'01', 3),
    (N'09556', N'Hà Đông', N'Ha Dong', N'Phường Hà Đông', N'Ha Dong Ward', N'ha_dong', N'12123', N'01', 3),
    (N'09562', N'Yên Nghĩa', N'Yen Nghia', N'Phường Yên Nghĩa', N'Yen Nghia Ward', N'yen_nghia', N'12116', N'01', 3),
    (N'09568', N'Phú Lương', N'Phu Luong', N'Phường Phú Lương', N'Phu Luong Ward', N'phu_luong', N'12120', N'01', 3),
    (N'09574', N'Sơn Tây', N'Son Tay', N'Phường Sơn Tây', N'Son Tay Ward', N'son_tay', N'12721', N'01', 3),
    (N'09604', N'Tùng Thiện', N'Tung Thien', N'Phường Tùng Thiện', N'Tung Thien Ward', N'tung_thien', N'12722', N'01', 3),
    (N'09616', N'Đoài Phương', N'Doai Phuong', N'Xã Đoài Phương', N'Doai Phuong Commune', N'doai_phuong', N'12723', N'01', 4),
    (N'09619', N'Quảng Oai', N'Quang Oai', N'Xã Quảng Oai', N'Quang Oai Commune', N'quang_oai', N'12637', N'01', 4),
    (N'09634', N'Cổ Đô', N'Co Do', N'Xã Cổ Đô', N'Co Do Commune', N'co_do', N'12614', N'01', 4),
    (N'09661', N'Minh Châu', N'Minh Chau', N'Xã Minh Châu', N'Minh Chau Commune', N'minh_chau', N'12608', N'01', 4),
    (N'09664', N'Vật Lại', N'Vat Lai', N'Xã Vật Lại', N'Vat Lai Commune', N'vat_lai', N'12620', N'01', 4),
    (N'09676', N'Bất Bạt', N'Bat Bat', N'Xã Bất Bạt', N'Bat Bat Commune', N'bat_bat', N'12638', N'01', 4),
    (N'09694', N'Suối Hai', N'Suoi Hai', N'Xã Suối Hai', N'Suoi Hai Commune', N'suoi_hai', N'12639', N'01', 4),
    (N'09700', N'Ba Vì', N'Ba Vi', N'Xã Ba Vì', N'Ba Vi Commune', N'ba_vi', N'12629', N'01', 4),
    (N'09706', N'Yên Bài', N'Yen Bai', N'Xã Yên Bài', N'Yen Bai Commune', N'yen_bai', N'12630', N'01', 4),
    (N'09715', N'Phúc Thọ', N'Phuc Tho', N'Xã Phúc Thọ', N'Phuc Tho Commune', N'phuc_tho', N'12806', N'01', 4),
    (N'09739', N'Phúc Lộc', N'Phuc Loc', N'Xã Phúc Lộc', N'Phuc Loc Commune', N'phuc_loc', N'12829', N'01', 4),
    (N'09772', N'Hát Môn', N'Hat Mon', N'Xã Hát Môn', N'Hat Mon Commune', N'hat_mon', N'12810', N'01', 4),
    (N'09784', N'Đan Phượng', N'Dan Phuong', N'Xã Đan Phượng', N'Dan Phuong Commune', N'dan_phuong', N'13007', N'01', 4),
    (N'09787', N'Liên Minh', N'Lien Minh', N'Xã Liên Minh', N'Lien Minh Commune', N'lien_minh', N'13023', N'01', 4),
    (N'09817', N'Ô Diên', N'O Dien', N'Xã Ô Diên', N'O Dien Commune', N'o_dien', N'13022', N'01', 4),
    (N'09832', N'Hoài Đức', N'Hoai Duc', N'Xã Hoài Đức', N'Hoai Duc Commune', N'hoai_duc', N'13226', N'01', 4),
    (N'09856', N'Dương Hoà', N'Duong Hoa', N'Xã Dương Hoà', N'Duong Hoa Commune', N'duong_hoa', N'13227', N'01', 4),
    (N'09871', N'Sơn Đồng', N'Son Dong', N'Xã Sơn Đồng', N'Son Dong Commune', N'son_dong', N'13224', N'01', 4),
    (N'09877', N'An Khánh', N'An Khanh', N'Xã An Khánh', N'An Khanh Commune', N'an_khanh', N'13219', N'01', 4),
    (N'09886', N'Dương Nội', N'Duong Noi', N'Phường Dương Nội', N'Duong Noi Ward', N'duong_noi', N'12114', N'01', 3),
    (N'09895', N'Quốc Oai', N'Quoc Oai', N'Xã Quốc Oai', N'Quoc Oai Commune', N'quoc_oai', N'13306', N'01', 4),
    (N'09910', N'Kiều Phú', N'Kieu Phu', N'Xã Kiều Phú', N'Kieu Phu Commune', N'kieu_phu', N'13327', N'01', 4),
    (N'09931', N'Hưng Đạo', N'Hung Dao', N'Xã Hưng Đạo', N'Hung Dao Commune', N'hung_dao', N'13325', N'01', 4),
    (N'09952', N'Phú Cát', N'Phu Cat', N'Xã Phú Cát', N'Phu Cat Commune', N'phu_cat', N'13314', N'01', 4),
    (N'09955', N'Thạch Thất', N'Thach That', N'Xã Thạch Thất', N'Thach That Commune', N'thach_that', N'13129', N'01', 4),
    (N'09982', N'Hạ Bằng', N'Ha Bang', N'Xã Hạ Bằng', N'Ha Bang Commune', N'ha_bang', N'13117', N'01', 4),
    (N'09988', N'Hoà Lạc', N'Hoa Lac', N'Xã Hoà Lạc', N'Hoa Lac Commune', N'hoa_lac', N'13131', N'01', 4),
    (N'10003', N'Tây Phương', N'Tay Phuong', N'Xã Tây Phương', N'Tay Phuong Commune', N'tay_phuong', N'13130', N'01', 4),
    (N'10015', N'Chương Mỹ', N'Chuong My', N'Phường Chương Mỹ', N'Chuong My Ward', N'chuong_my', N'13438', N'01', 3),
    (N'10030', N'Phú Nghĩa', N'Phu Nghia', N'Xã Phú Nghĩa', N'Phu Nghia Commune', N'phu_nghia', N'13411', N'01', 4),
    (N'10045', N'Xuân Mai', N'Xuan Mai', N'Xã Xuân Mai', N'Xuan Mai Commune', N'xuan_mai', N'13417', N'01', 4),
    (N'10072', N'Quảng Bị', N'Quang Bi', N'Xã Quảng Bị', N'Quang Bi Commune', N'quang_bi', N'13432', N'01', 4),
    (N'10081', N'Trần Phú', N'Tran Phu', N'Xã Trần Phú', N'Tran Phu Commune', N'tran_phu', N'13423', N'01', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'10096', N'Hoà Phú', N'Hoa Phu', N'Xã Hoà Phú', N'Hoa Phu Commune', N'hoa_phu', N'13427', N'01', 4),
    (N'10114', N'Thanh Oai', N'Thanh Oai', N'Xã Thanh Oai', N'Thanh Oai Commune', N'thanh_oai', N'13527', N'01', 4),
    (N'10126', N'Bình Minh', N'Binh Minh', N'Xã Bình Minh', N'Binh Minh Commune', N'binh_minh', N'13512', N'01', 4),
    (N'10144', N'Tam Hưng', N'Tam Hung', N'Xã Tam Hưng', N'Tam Hung Commune', N'tam_hung', N'13510', N'01', 4),
    (N'10180', N'Dân Hoà', N'Dan Hoa', N'Xã Dân Hoà', N'Dan Hoa Commune', N'dan_hoa', N'13521', N'01', 4),
    (N'10183', N'Thường Tín', N'Thuong Tin', N'Xã Thường Tín', N'Thuong Tin Commune', N'thuong_tin', N'13606', N'01', 4),
    (N'10210', N'Hồng Vân', N'Hong Van', N'Xã Hồng Vân', N'Hong Van Commune', N'hong_van', N'13611', N'01', 4),
    (N'10231', N'Thượng Phúc', N'Thuong Phuc', N'Xã Thượng Phúc', N'Thuong Phuc Commune', N'thuong_phuc', N'13635', N'01', 4),
    (N'10237', N'Chương Dương', N'Chuong Duong', N'Xã Chương Dương', N'Chuong Duong Commune', N'chuong_duong', N'13632', N'01', 4),
    (N'10273', N'Phú Xuyên', N'Phu Xuyen', N'Xã Phú Xuyên', N'Phu Xuyen Commune', N'phu_xuyen', N'13906', N'01', 4),
    (N'10279', N'Phượng Dực', N'Phuong Duc', N'Xã Phượng Dực', N'Phuong Duc Commune', N'phuong_duc', N'13921', N'01', 4),
    (N'10330', N'Chuyên Mỹ', N'Chuyen My', N'Xã Chuyên Mỹ', N'Chuyen My Commune', N'chuyen_my', N'13926', N'01', 4),
    (N'10342', N'Đại Xuyên', N'Dai Xuyen', N'Xã Đại Xuyên', N'Dai Xuyen Commune', N'dai_xuyen', N'13930', N'01', 4),
    (N'10354', N'Vân Đình', N'Van Dinh', N'Xã Vân Đình', N'Van Dinh Commune', N'van_dinh', N'13806', N'01', 4),
    (N'10369', N'Ứng Thiên', N'Ung Thien', N'Xã Ứng Thiên', N'Ung Thien Commune', N'ung_thien', N'13835', N'01', 4),
    (N'10402', N'Ứng Hoà', N'Ung Hoa', N'Xã Ứng Hoà', N'Ung Hoa Commune', N'ung_hoa', N'13837', N'01', 4),
    (N'10417', N'Hoà Xá', N'Hoa Xa', N'Xã Hoà Xá', N'Hoa Xa Commune', N'hoa_xa', N'13836', N'01', 4),
    (N'10441', N'Mỹ Đức', N'My Duc', N'Xã Mỹ Đức', N'My Duc Commune', N'my_duc', N'13728', N'01', 4),
    (N'10459', N'Phúc Sơn', N'Phuc Son', N'Xã Phúc Sơn', N'Phuc Son Commune', N'phuc_son', N'13729', N'01', 4),
    (N'10465', N'Hồng Sơn', N'Hong Son', N'Xã Hồng Sơn', N'Hong Son Commune', N'hong_son', N'13718', N'01', 4),
    (N'10489', N'Hương Sơn', N'Huong Son', N'Xã Hương Sơn', N'Huong Son Commune', N'huong_son', N'13723', N'01', 4),
    (N'10507', N'Thành Đông', N'Thanh Dong', N'Phường Thành Đông', N'Thanh Dong Ward', N'thanh_dong', N'03128', N'31', 3),
    (N'10525', N'Hải Dương', N'Hai Duong', N'Phường Hải Dương', N'Hai Duong Ward', N'hai_duong', N'03127', N'31', 3),
    (N'10532', N'Lê Thanh Nghị', N'Le Thanh Nghi', N'Phường Lê Thanh Nghị', N'Le Thanh Nghi Ward', N'le_thanh_nghi', N'03112', N'31', 3),
    (N'10537', N'Tân Hưng', N'Tan Hung', N'Phường Tân Hưng', N'Tan Hung Ward', N'tan_hung', N'03120', N'31', 3),
    (N'10543', N'Việt Hoà', N'Viet Hoa', N'Phường Việt Hoà', N'Viet Hoa Ward', N'viet_hoa', N'03125', N'31', 3),
    (N'10546', N'Chí Linh', N'Chi Linh', N'Phường Chí Linh', N'Chi Linh Ward', N'chi_linh', N'03527', N'31', 3),
    (N'10549', N'Chu Văn An', N'Chu Van An', N'Phường Chu Văn An', N'Chu Van An Ward', N'chu_van_an', N'03526', N'31', 3),
    (N'10552', N'Nguyễn Trãi', N'Nguyen Trai', N'Phường Nguyễn Trãi', N'Nguyen Trai Ward', N'nguyen_trai', N'03529', N'31', 3),
    (N'10570', N'Trần Hưng Đạo', N'Tran Hung Dao', N'Phường Trần Hưng Đạo', N'Tran Hung Dao Ward', N'tran_hung_dao', N'03528', N'31', 3),
    (N'10573', N'Trần Nhân Tông', N'Tran Nhan Tong', N'Phường Trần Nhân Tông', N'Tran Nhan Tong Ward', N'tran_nhan_tong', N'03530', N'31', 3),
    (N'10603', N'Lê Đại Hành', N'Le Dai Hanh', N'Phường Lê Đại Hành', N'Le Dai Hanh Ward', N'le_dai_hanh', N'03531', N'31', 3),
    (N'10606', N'Nam Sách', N'Nam Sach', N'Xã Nam Sách', N'Nam Sach Commune', N'nam_sach', N'03556', N'31', 4),
    (N'10615', N'Hợp Tiến', N'Hop Tien', N'Xã Hợp Tiến', N'Hop Tien Commune', N'hop_tien', N'03564', N'31', 4),
    (N'10633', N'Trần Phú', N'Tran Phu', N'Xã Trần Phú', N'Tran Phu Commune', N'tran_phu', N'03566', N'31', 4),
    (N'10642', N'Thái Tân', N'Thai Tan', N'Xã Thái Tân', N'Thai Tan Commune', N'thai_tan', N'03570', N'31', 4),
    (N'10645', N'An Phú', N'An Phu', N'Xã An Phú', N'An Phu Commune', N'an_phu', N'03557', N'31', 4),
    (N'10660', N'Ái Quốc', N'Ai Quoc', N'Phường Ái Quốc', N'Ai Quoc Ward', N'ai_quoc', N'03122', N'31', 3),
    (N'10675', N'Kinh Môn', N'Kinh Mon', N'Phường Kinh Môn', N'Kinh Mon Ward', N'kinh_mon', N'03431', N'31', 3),
    (N'10678', N'Bắc An Phụ', N'Bac An Phu', N'Phường Bắc An Phụ', N'Bac An Phu Ward', N'bac_an_phu', N'03434', N'31', 3),
    (N'10705', N'Nam An Phụ', N'Nam An Phu', N'Xã Nam An Phụ', N'Nam An Phu Commune', N'nam_an_phu', N'03437', N'31', 4),
    (N'10714', N'Nhị Chiểu', N'Nhi Chieu', N'Phường Nhị Chiểu', N'Nhi Chieu Ward', N'nhi_chieu', N'03436', N'31', 3),
    (N'10726', N'Phạm Sư Mạnh', N'Pham Su Manh', N'Phường Phạm Sư Mạnh', N'Pham Su Manh Ward', N'pham_su_manh', N'03435', N'31', 3),
    (N'10729', N'Trần Liễu', N'Tran Lieu', N'Phường Trần Liễu', N'Tran Lieu Ward', N'tran_lieu', N'03433', N'31', 3),
    (N'10744', N'Nguyễn Đại Năng', N'Nguyen Dai Nang', N'Phường Nguyễn Đại Năng', N'Nguyen Dai Nang Ward', N'nguyen_dai_nang', N'03432', N'31', 3),
    (N'10750', N'Phú Thái', N'Phu Thai', N'Xã Phú Thái', N'Phu Thai Commune', N'phu_thai', N'03306', N'31', 4),
    (N'10756', N'Lai Khê', N'Lai Khe', N'Xã Lai Khê', N'Lai Khe Commune', N'lai_khe', N'03312', N'31', 4),
    (N'10792', N'An Thành', N'An Thanh', N'Xã An Thành', N'An Thanh Commune', N'an_thanh', N'03327', N'31', 4),
    (N'10804', N'Kim Thành', N'Kim Thanh', N'Xã Kim Thành', N'Kim Thanh Commune', N'kim_thanh', N'03328', N'31', 4),
    (N'10813', N'Thanh Hà', N'Thanh Ha', N'Xã Thanh Hà', N'Thanh Ha Commune', N'thanh_ha', N'03206', N'31', 4),
    (N'10816', N'Hà Bắc', N'Ha Bac', N'Xã Hà Bắc', N'Ha Bac Commune', N'ha_bac', N'03232', N'31', 4),
    (N'10837', N'Nam Đồng', N'Nam Dong', N'Phường Nam Đồng', N'Nam Dong Ward', N'nam_dong', N'03121', N'31', 3),
    (N'10843', N'Hà Nam', N'Ha Nam', N'Xã Hà Nam', N'Ha Nam Commune', N'ha_nam', N'03233', N'31', 4),
    (N'10846', N'Hà Tây', N'Ha Tay', N'Xã Hà Tây', N'Ha Tay Commune', N'ha_tay', N'03231', N'31', 4),
    (N'10882', N'Hà Đông', N'Ha Dong', N'Xã Hà Đông', N'Ha Dong Commune', N'ha_dong', N'03234', N'31', 4),
    (N'10888', N'Cẩm Giang', N'Cam Giang', N'Xã Cẩm Giang', N'Cam Giang Commune', N'cam_giang', N'03606', N'31', 4),
    (N'10891', N'Tứ Minh', N'Tu Minh', N'Phường Tứ Minh', N'Tu Minh Ward', N'tu_minh', N'03126', N'31', 3),
    (N'10903', N'Cẩm Giàng', N'Cam Giang', N'Xã Cẩm Giàng', N'Cam Giang Commune', N'cam_giang', N'03626', N'31', 4),
    (N'10909', N'Tuệ Tĩnh', N'Tue Tinh', N'Xã Tuệ Tĩnh', N'Tue Tinh Commune', N'tue_tinh', N'03627', N'31', 4),
    (N'10930', N'Mao Điền', N'Mao Dien', N'Xã Mao Điền', N'Mao Dien Commune', N'mao_dien', N'03625', N'31', 4),
    (N'10945', N'Kẻ Sặt', N'Ke Sat', N'Xã Kẻ Sặt', N'Ke Sat Commune', N'ke_sat', N'03706', N'31', 4),
    (N'10966', N'Bình Giang', N'Binh Giang', N'Xã Bình Giang', N'Binh Giang Commune', N'binh_giang', N'03724', N'31', 4),
    (N'10972', N'Đường An', N'Duong An', N'Xã Đường An', N'Duong An Commune', N'duong_an', N'03725', N'31', 4),
    (N'10993', N'Thượng Hồng', N'Thuong Hong', N'Xã Thượng Hồng', N'Thuong Hong Commune', N'thuong_hong', N'03726', N'31', 4),
    (N'10999', N'Gia Lộc', N'Gia Loc', N'Xã Gia Lộc', N'Gia Loc Commune', N'gia_loc', N'03656', N'31', 4),
    (N'11002', N'Thạch Khôi', N'Thach Khoi', N'Phường Thạch Khôi', N'Thach Khoi Ward', N'thach_khoi', N'03119', N'31', 3),
    (N'11020', N'Yết Kiêu', N'Yet Kieu', N'Xã Yết Kiêu', N'Yet Kieu Commune', N'yet_kieu', N'03665', N'31', 4),
    (N'11050', N'Gia Phúc', N'Gia Phuc', N'Xã Gia Phúc', N'Gia Phuc Commune', N'gia_phuc', N'03657', N'31', 4),
    (N'11065', N'Trường Tân', N'Truong Tan', N'Xã Trường Tân', N'Truong Tan Commune', N'truong_tan', N'03679', N'31', 4),
    (N'11074', N'Tứ Kỳ', N'Tu Ky', N'Xã Tứ Kỳ', N'Tu Ky Commune', N'tu_ky', N'03906', N'31', 4),
    (N'11086', N'Đại Sơn', N'Dai Son', N'Xã Đại Sơn', N'Dai Son Commune', N'dai_son', N'03912', N'31', 4),
    (N'11113', N'Tân Kỳ', N'Tan Ky', N'Xã Tân Kỳ', N'Tan Ky Commune', N'tan_ky', N'03916', N'31', 4),
    (N'11131', N'Chí Minh', N'Chi Minh', N'Xã Chí Minh', N'Chi Minh Commune', N'chi_minh', N'03907', N'31', 4),
    (N'11140', N'Lạc Phượng', N'Lac Phuong', N'Xã Lạc Phượng', N'Lac Phuong Commune', N'lac_phuong', N'03924', N'31', 4),
    (N'11146', N'Nguyên Giáp', N'Nguyen Giap', N'Xã Nguyên Giáp', N'Nguyen Giap Commune', N'nguyen_giap', N'03928', N'31', 4),
    (N'11164', N'Vĩnh Lại', N'Vinh Lai', N'Xã Vĩnh Lại', N'Vinh Lai Commune', N'vinh_lai', N'03834', N'31', 4),
    (N'11167', N'Tân An', N'Tan An', N'Xã Tân An', N'Tan An Commune', N'tan_an', N'03836', N'31', 4),
    (N'11203', N'Ninh Giang', N'Ninh Giang', N'Xã Ninh Giang', N'Ninh Giang Commune', N'ninh_giang', N'03806', N'31', 4),
    (N'11218', N'Hồng Châu', N'Hong Chau', N'Xã Hồng Châu', N'Hong Chau Commune', N'hong_chau', N'03837', N'31', 4),
    (N'11224', N'Khúc Thừa Dụ', N'Khuc Thua Du', N'Xã Khúc Thừa Dụ', N'Khuc Thua Du Commune', N'khuc_thua_du', N'03835', N'31', 4),
    (N'11239', N'Thanh Miện', N'Thanh Mien', N'Xã Thanh Miện', N'Thanh Mien Commune', N'thanh_mien', N'03756', N'31', 4),
    (N'11242', N'Nguyễn Lương Bằng', N'Nguyen Luong Bang', N'Xã Nguyễn Lương Bằng', N'Nguyen Luong Bang Commune', N'nguyen_luong_bang', N'03777', N'31', 4),
    (N'11254', N'Bắc Thanh Miện', N'Bac Thanh Mien', N'Xã Bắc Thanh Miện', N'Bac Thanh Mien Commune', N'bac_thanh_mien', N'03775', N'31', 4),
    (N'11257', N'Hải Hưng', N'Hai Hung', N'Xã Hải Hưng', N'Hai Hung Commune', N'hai_hung', N'03776', N'31', 4),
    (N'11284', N'Nam Thanh Miện', N'Nam Thanh Mien', N'Xã Nam Thanh Miện', N'Nam Thanh Mien Commune', N'nam_thanh_mien', N'03778', N'31', 4),
    (N'11311', N'Hồng Bàng', N'Hong Bang', N'Phường Hồng Bàng', N'Hong Bang Ward', N'hong_bang', N'04117', N'31', 3),
    (N'11329', N'Ngô Quyền', N'Ngo Quyen', N'Phường Ngô Quyền', N'Ngo Quyen Ward', N'ngo_quyen', N'04219', N'31', 3),
    (N'11359', N'Gia Viên', N'Gia Vien', N'Phường Gia Viên', N'Gia Vien Ward', N'gia_vien', N'04213', N'31', 3),
    (N'11383', N'Lê Chân', N'Le Chan', N'Phường Lê Chân', N'Le Chan Ward', N'le_chan', N'04721', N'31', 3),
    (N'11407', N'An Biên', N'An Bien', N'Phường An Biên', N'An Bien Ward', N'an_bien', N'04707', N'31', 3),
    (N'11411', N'Đông Hải', N'Dong Hai', N'Phường Đông Hải', N'Dong Hai Ward', N'dong_hai', N'04815', N'31', 3),
    (N'11413', N'Hải An', N'Hai An', N'Phường Hải An', N'Hai An Ward', N'hai_an', N'04814', N'31', 3),
    (N'11443', N'Kiến An', N'Kien An', N'Phường Kiến An', N'Kien An Ward', N'kien_an', N'04616', N'31', 3),
    (N'11446', N'Phù Liễn', N'Phu Lien', N'Phường Phù Liễn', N'Phu Lien Ward', N'phu_lien', N'04617', N'31', 3),
    (N'11455', N'Đồ Sơn', N'Do Son', N'Phường Đồ Sơn', N'Do Son Ward', N'do_son', N'05014', N'31', 3),
    (N'11473', N'Bạch Đằng', N'Bach Dang', N'Phường Bạch Đằng', N'Bach Dang Ward', N'bach_dang', N'04318', N'31', 3),
    (N'11488', N'Lưu Kiếm', N'Luu Kiem', N'Phường Lưu Kiếm', N'Luu Kiem Ward', N'luu_kiem', N'04330', N'31', 3),
    (N'11503', N'Việt Khê', N'Viet Khe', N'Xã Việt Khê', N'Viet Khe Commune', N'viet_khe', N'04343', N'31', 4),
    (N'11506', N'Lê Ích Mộc', N'Le Ich Moc', N'Phường Lê Ích Mộc', N'Le Ich Moc Ward', N'le_ich_moc', N'04346', N'31', 3),
    (N'11533', N'Hoà Bình', N'Hoa Binh', N'Phường Hoà Bình', N'Hoa Binh Ward', N'hoa_binh', N'04308', N'31', 3)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'11542', N'Nam Triệu', N'Nam Trieu', N'Phường Nam Triệu', N'Nam Trieu Ward', N'nam_trieu', N'04345', N'31', 3),
    (N'11557', N'Thiên Hương', N'Thien Huong', N'Phường Thiên Hương', N'Thien Huong Ward', N'thien_huong', N'04338', N'31', 3),
    (N'11560', N'Thuỷ Nguyên', N'Thuy Nguyen', N'Phường Thuỷ Nguyên', N'Thuy Nguyen Ward', N'thuy_nguyen', N'04344', N'31', 3),
    (N'11581', N'An Dương', N'An Duong', N'Phường An Dương', N'An Duong Ward', N'an_duong', N'04422', N'31', 3),
    (N'11593', N'An Phong', N'An Phong', N'Phường An Phong', N'An Phong Ward', N'an_phong', N'04424', N'31', 3),
    (N'11602', N'Hồng An', N'Hong An', N'Phường Hồng An', N'Hong An Ward', N'hong_an', N'04118', N'31', 3),
    (N'11617', N'An Hải', N'An Hai', N'Phường An Hải', N'An Hai Ward', N'an_hai', N'04423', N'31', 3),
    (N'11629', N'An Lão', N'An Lao', N'Xã An Lão', N'An Lao Commune', N'an_lao', N'04506', N'31', 4),
    (N'11635', N'An Trường', N'An Truong', N'Xã An Trường', N'An Truong Commune', N'an_truong', N'04526', N'31', 4),
    (N'11647', N'An Quang', N'An Quang', N'Xã An Quang', N'An Quang Commune', N'an_quang', N'04525', N'31', 4),
    (N'11668', N'An Khánh', N'An Khanh', N'Xã An Khánh', N'An Khanh Commune', N'an_khanh', N'04524', N'31', 4),
    (N'11674', N'An Hưng', N'An Hung', N'Xã An Hưng', N'An Hung Commune', N'an_hung', N'04523', N'31', 4),
    (N'11680', N'Kiến Thuỵ', N'Kien Thuy', N'Xã Kiến Thuỵ', N'Kien Thuy Commune', N'kien_thuy', N'05124', N'31', 4),
    (N'11689', N'Hưng Đạo', N'Hung Dao', N'Phường Hưng Đạo', N'Hung Dao Ward', N'hung_dao', N'04907', N'31', 3),
    (N'11692', N'Dương Kinh', N'Duong Kinh', N'Phường Dương Kinh', N'Duong Kinh Ward', N'duong_kinh', N'04912', N'31', 3),
    (N'11713', N'Nghi Dương', N'Nghi Duong', N'Xã Nghi Dương', N'Nghi Duong Commune', N'nghi_duong', N'05127', N'31', 4),
    (N'11725', N'Kiến Minh', N'Kien Minh', N'Xã Kiến Minh', N'Kien Minh Commune', N'kien_minh', N'05125', N'31', 4),
    (N'11728', N'Kiến Hưng', N'Kien Hung', N'Xã Kiến Hưng', N'Kien Hung Commune', N'kien_hung', N'05115', N'31', 4),
    (N'11737', N'Nam Đồ Sơn', N'Nam Do Son', N'Phường Nam Đồ Sơn', N'Nam Do Son Ward', N'nam_do_son', N'05013', N'31', 3),
    (N'11749', N'Kiến Hải', N'Kien Hai', N'Xã Kiến Hải', N'Kien Hai Commune', N'kien_hai', N'05126', N'31', 4),
    (N'11755', N'Tiên Lãng', N'Tien Lang', N'Xã Tiên Lãng', N'Tien Lang Commune', N'tien_lang', N'05206', N'31', 4),
    (N'11761', N'Quyết Thắng', N'Quyet Thang', N'Xã Quyết Thắng', N'Quyet Thang Commune', N'quyet_thang', N'05229', N'31', 4),
    (N'11779', N'Tân Minh', N'Tan Minh', N'Xã Tân Minh', N'Tan Minh Commune', N'tan_minh', N'05217', N'31', 4),
    (N'11791', N'Tiên Minh', N'Tien Minh', N'Xã Tiên Minh', N'Tien Minh Commune', N'tien_minh', N'05218', N'31', 4),
    (N'11806', N'Chấn Hưng', N'Chan Hung', N'Xã Chấn Hưng', N'Chan Hung Commune', N'chan_hung', N'05230', N'31', 4),
    (N'11809', N'Hùng Thắng', N'Hung Thang', N'Xã Hùng Thắng', N'Hung Thang Commune', N'hung_thang', N'05224', N'31', 4),
    (N'11824', N'Vĩnh Bảo', N'Vinh Bao', N'Xã Vĩnh Bảo', N'Vinh Bao Commune', N'vinh_bao', N'05306', N'31', 4),
    (N'11836', N'Vĩnh Thịnh', N'Vinh Thinh', N'Xã Vĩnh Thịnh', N'Vinh Thinh Commune', N'vinh_thinh', N'05338', N'31', 4),
    (N'11842', N'Vĩnh Thuận', N'Vinh Thuan', N'Xã Vĩnh Thuận', N'Vinh Thuan Commune', N'vinh_thuan', N'05339', N'31', 4),
    (N'11848', N'Vĩnh Hoà', N'Vinh Hoa', N'Xã Vĩnh Hoà', N'Vinh Hoa Commune', N'vinh_hoa', N'05314', N'31', 4),
    (N'11875', N'Vĩnh Hải', N'Vinh Hai', N'Xã Vĩnh Hải', N'Vinh Hai Commune', N'vinh_hai', N'05319', N'31', 4),
    (N'11887', N'Vĩnh Am', N'Vinh Am', N'Xã Vĩnh Am', N'Vinh Am Commune', N'vinh_am', N'05337', N'31', 4),
    (N'11911', N'Nguyễn Bỉnh Khiêm', N'Nguyen Binh Khiem', N'Xã Nguyễn Bỉnh Khiêm', N'Nguyen Binh Khiem Commune', N'nguyen_binh_khiem', N'05336', N'31', 4),
    (N'11914', N'Cát Hải', N'Cat Hai', N'Đặc khu Cát Hải', N'Cat Hai Special administrative region', N'cat_hai', N'05418', N'31', 5),
    (N'11948', N'Bạch Long Vĩ', N'Bach Long Vi', N'Đặc khu Bạch Long Vĩ', N'Bach Long Vi Special administrative region', N'bach_long_vi', N'05506', N'31', 5),
    (N'11953', N'Phố Hiến', N'Pho Hien', N'Phường Phố Hiến', N'Pho Hien Ward', N'pho_hien', N'17123', N'33', 3),
    (N'11977', N'Tân Hưng', N'Tan Hung', N'Xã Tân Hưng', N'Tan Hung Commune', N'tan_hung', N'17121', N'33', 4),
    (N'11980', N'Hồng Châu', N'Hong Chau', N'Phường Hồng Châu', N'Hong Chau Ward', N'hong_chau', N'17110', N'33', 3),
    (N'11983', N'Sơn Nam', N'Son Nam', N'Phường Sơn Nam', N'Son Nam Ward', N'son_nam', N'17124', N'33', 3),
    (N'11992', N'Lạc Đạo', N'Lac Dao', N'Xã Lạc Đạo', N'Lac Dao Commune', N'lac_dao', N'17607', N'33', 4),
    (N'11995', N'Đại Đồng', N'Dai Dong', N'Xã Đại Đồng', N'Dai Dong Commune', N'dai_dong', N'17609', N'33', 4),
    (N'12004', N'Như Quỳnh', N'Nhu Quynh', N'Xã Như Quỳnh', N'Nhu Quynh Commune', N'nhu_quynh', N'17606', N'33', 4),
    (N'12019', N'Văn Giang', N'Van Giang', N'Xã Văn Giang', N'Van Giang Commune', N'van_giang', N'17656', N'33', 4),
    (N'12025', N'Phụng Công', N'Phung Cong', N'Xã Phụng Công', N'Phung Cong Commune', N'phung_cong', N'17659', N'33', 4),
    (N'12031', N'Nghĩa Trụ', N'Nghia Tru', N'Xã Nghĩa Trụ', N'Nghia Tru Commune', N'nghia_tru', N'17660', N'33', 4),
    (N'12049', N'Mễ Sở', N'Me So', N'Xã Mễ Sở', N'Me So Commune', N'me_so', N'17666', N'33', 4),
    (N'12064', N'Nguyễn Văn Linh', N'Nguyen Van Linh', N'Xã Nguyễn Văn Linh', N'Nguyen Van Linh Commune', N'nguyen_van_linh', N'17707', N'33', 4),
    (N'12070', N'Hoàn Long', N'Hoan Long', N'Xã Hoàn Long', N'Hoan Long Commune', N'hoan_long', N'17712', N'33', 4),
    (N'12073', N'Yên Mỹ', N'Yen My', N'Xã Yên Mỹ', N'Yen My Commune', N'yen_my', N'17706', N'33', 4),
    (N'12091', N'Việt Yên', N'Viet Yen', N'Xã Việt Yên', N'Viet Yen Commune', N'viet_yen', N'17716', N'33', 4),
    (N'12103', N'Mỹ Hào', N'My Hao', N'Phường Mỹ Hào', N'My Hao Ward', N'my_hao', N'17519', N'33', 3),
    (N'12127', N'Thượng Hồng', N'Thuong Hong', N'Phường Thượng Hồng', N'Thuong Hong Ward', N'thuong_hong', N'17521', N'33', 3),
    (N'12133', N'Đường Hào', N'Duong Hao', N'Phường Đường Hào', N'Duong Hao Ward', N'duong_hao', N'17520', N'33', 3),
    (N'12142', N'Ân Thi', N'An Thi', N'Xã Ân Thi', N'An Thi Commune', N'an_thi', N'17406', N'33', 4),
    (N'12148', N'Phạm Ngũ Lão', N'Pham Ngu Lao', N'Xã Phạm Ngũ Lão', N'Pham Ngu Lao Commune', N'pham_ngu_lao', N'17427', N'33', 4),
    (N'12166', N'Xuân Trúc', N'Xuan Truc', N'Xã Xuân Trúc', N'Xuan Truc Commune', N'xuan_truc', N'17414', N'33', 4),
    (N'12184', N'Nguyễn Trãi', N'Nguyen Trai', N'Xã Nguyễn Trãi', N'Nguyen Trai Commune', N'nguyen_trai', N'17420', N'33', 4),
    (N'12196', N'Hồng Quang', N'Hong Quang', N'Xã Hồng Quang', N'Hong Quang Commune', N'hong_quang', N'17425', N'33', 4),
    (N'12205', N'Khoái Châu', N'Khoai Chau', N'Xã Khoái Châu', N'Khoai Chau Commune', N'khoai_chau', N'17806', N'33', 4),
    (N'12223', N'Triệu Việt Vương', N'Trieu Viet Vuong', N'Xã Triệu Việt Vương', N'Trieu Viet Vuong Commune', N'trieu_viet_vuong', N'17831', N'33', 4),
    (N'12238', N'Việt Tiến', N'Viet Tien', N'Xã Việt Tiến', N'Viet Tien Commune', N'viet_tien', N'17832', N'33', 4),
    (N'12247', N'Châu Ninh', N'Chau Ninh', N'Xã Châu Ninh', N'Chau Ninh Commune', N'chau_ninh', N'17833', N'33', 4),
    (N'12271', N'Chí Minh', N'Chi Minh', N'Xã Chí Minh', N'Chi Minh Commune', N'chi_minh', N'17826', N'33', 4),
    (N'12280', N'Lương Bằng', N'Luong Bang', N'Xã Lương Bằng', N'Luong Bang Commune', N'luong_bang', N'17906', N'33', 4),
    (N'12286', N'Nghĩa Dân', N'Nghia Dan', N'Xã Nghĩa Dân', N'Nghia Dan Commune', N'nghia_dan', N'17907', N'33', 4),
    (N'12313', N'Đức Hợp', N'Duc Hop', N'Xã Đức Hợp', N'Duc Hop Commune', N'duc_hop', N'17918', N'33', 4),
    (N'12322', N'Hiệp Cường', N'Hiep Cuong', N'Xã Hiệp Cường', N'Hiep Cuong Commune', N'hiep_cuong', N'17922', N'33', 4),
    (N'12337', N'Hoàng Hoa Thám', N'Hoang Hoa Tham', N'Xã Hoàng Hoa Thám', N'Hoang Hoa Tham Commune', N'hoang_hoa_tham', N'17222', N'33', 4),
    (N'12361', N'Tiên Hoa', N'Tien Hoa', N'Xã Tiên Hoa', N'Tien Hoa Commune', N'tien_hoa', N'17223', N'33', 4),
    (N'12364', N'Tiên Lữ', N'Tien Lu', N'Xã Tiên Lữ', N'Tien Lu Commune', N'tien_lu', N'17221', N'33', 4),
    (N'12391', N'Quang Hưng', N'Quang Hung', N'Xã Quang Hưng', N'Quang Hung Commune', N'quang_hung', N'17309', N'33', 4),
    (N'12406', N'Đoàn Đào', N'Doan Dao', N'Xã Đoàn Đào', N'Doan Dao Commune', N'doan_dao', N'17311', N'33', 4),
    (N'12424', N'Tiên Tiến', N'Tien Tien', N'Xã Tiên Tiến', N'Tien Tien Commune', N'tien_tien', N'17315', N'33', 4),
    (N'12427', N'Tống Trân', N'Tong Tran', N'Xã Tống Trân', N'Tong Tran Commune', N'tong_tran', N'17319', N'33', 4),
    (N'12452', N'Trần Hưng Đạo', N'Tran Hung Dao', N'Phường Trần Hưng Đạo', N'Tran Hung Dao Ward', N'tran_hung_dao', N'06106', N'33', 3),
    (N'12454', N'Trần Lãm', N'Tran Lam', N'Phường Trần Lãm', N'Tran Lam Ward', N'tran_lam', N'06122', N'33', 3),
    (N'12466', N'Vũ Phúc', N'Vu Phuc', N'Phường Vũ Phúc', N'Vu Phuc Ward', N'vu_phuc', N'06119', N'33', 3),
    (N'12472', N'Quỳnh Phụ', N'Quynh Phu', N'Xã Quỳnh Phụ', N'Quynh Phu Commune', N'quynh_phu', N'06644', N'33', 4),
    (N'12499', N'A Sào', N'A Sao', N'Xã A Sào', N'A Sao Commune', N'a_sao', N'06675', N'33', 4),
    (N'12511', N'Minh Thọ', N'Minh Tho', N'Xã Minh Thọ', N'Minh Tho Commune', N'minh_tho', N'06645', N'33', 4),
    (N'12517', N'Ngọc Lâm', N'Ngoc Lam', N'Xã Ngọc Lâm', N'Ngoc Lam Commune', N'ngoc_lam', N'06648', N'33', 4),
    (N'12523', N'Phụ Dực', N'Phu Duc', N'Xã Phụ Dực', N'Phu Duc Commune', N'phu_duc', N'06676', N'33', 4),
    (N'12526', N'Đồng Bằng', N'Dong Bang', N'Xã Đồng Bằng', N'Dong Bang Commune', N'dong_bang', N'06649', N'33', 4),
    (N'12532', N'Nguyễn Du', N'Nguyen Du', N'Xã Nguyễn Du', N'Nguyen Du Commune', N'nguyen_du', N'06646', N'33', 4),
    (N'12577', N'Quỳnh An', N'Quynh An', N'Xã Quỳnh An', N'Quynh An Commune', N'quynh_an', N'06647', N'33', 4),
    (N'12583', N'Tân Tiến', N'Tan Tien', N'Xã Tân Tiến', N'Tan Tien Commune', N'tan_tien', N'06677', N'33', 4),
    (N'12586', N'Hưng Hà', N'Hung Ha', N'Xã Hưng Hà', N'Hung Ha Commune', N'hung_ha', N'06706', N'33', 4),
    (N'12595', N'Ngự Thiên', N'Ngu Thien', N'Xã Ngự Thiên', N'Ngu Thien Commune', N'ngu_thien', N'06745', N'33', 4),
    (N'12613', N'Long Hưng', N'Long Hung', N'Xã Long Hưng', N'Long Hung Commune', N'long_hung', N'06746', N'33', 4),
    (N'12619', N'Diên Hà', N'Dien Ha', N'Xã Diên Hà', N'Dien Ha Commune', N'dien_ha', N'06744', N'33', 4),
    (N'12631', N'Thần Khê', N'Than Khe', N'Xã Thần Khê', N'Than Khe Commune', N'than_khe', N'06743', N'33', 4),
    (N'12634', N'Tiên La', N'Tien La', N'Xã Tiên La', N'Tien La Commune', N'tien_la', N'06741', N'33', 4),
    (N'12676', N'Lê Quý Đôn', N'Le Quy Don', N'Xã Lê Quý Đôn', N'Le Quy Don Commune', N'le_quy_don', N'06742', N'33', 4),
    (N'12685', N'Hồng Minh', N'Hong Minh', N'Xã Hồng Minh', N'Hong Minh Commune', N'hong_minh', N'06738', N'33', 4),
    (N'12688', N'Đông Hưng', N'Dong Hung', N'Xã Đông Hưng', N'Dong Hung Commune', N'dong_hung', N'06806', N'33', 4),
    (N'12694', N'Bắc Đông Hưng', N'Bac Dong Hung', N'Xã Bắc Đông Hưng', N'Bac Dong Hung Commune', N'bac_dong_hung', N'06850', N'33', 4),
    (N'12700', N'Bắc Tiên Hưng', N'Bac Tien Hung', N'Xã Bắc Tiên Hưng', N'Bac Tien Hung Commune', N'bac_tien_hung', N'06854', N'33', 4),
    (N'12736', N'Đông Tiên Hưng', N'Dong Tien Hung', N'Xã Đông Tiên Hưng', N'Dong Tien Hung Commune', N'dong_tien_hung', N'06853', N'33', 4),
    (N'12745', N'Bắc Đông Quan', N'Bac Dong Quan', N'Xã Bắc Đông Quan', N'Bac Dong Quan Commune', N'bac_dong_quan', N'06856', N'33', 4),
    (N'12754', N'Tiên Hưng', N'Tien Hung', N'Xã Tiên Hưng', N'Tien Hung Commune', N'tien_hung', N'06852', N'33', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'12763', N'Nam Tiên Hưng', N'Nam Tien Hung', N'Xã Nam Tiên Hưng', N'Nam Tien Hung Commune', N'nam_tien_hung', N'06855', N'33', 4),
    (N'12775', N'Nam Đông Hưng', N'Nam Dong Hung', N'Xã Nam Đông Hưng', N'Nam Dong Hung Commune', N'nam_dong_hung', N'06851', N'33', 4),
    (N'12793', N'Đông Quan', N'Dong Quan', N'Xã Đông Quan', N'Dong Quan Commune', N'dong_quan', N'06843', N'33', 4),
    (N'12817', N'Trà Lý', N'Tra Ly', N'Phường Trà Lý', N'Tra Ly Ward', N'tra_ly', N'06126', N'33', 3),
    (N'12826', N'Thái Thuỵ', N'Thai Thuy', N'Xã Thái Thuỵ', N'Thai Thuy Commune', N'thai_thuy', N'06454', N'33', 4),
    (N'12850', N'Tây Thuỵ Anh', N'Tay Thuy Anh', N'Xã Tây Thuỵ Anh', N'Tay Thuy Anh Commune', N'tay_thuy_anh', N'06458', N'33', 4),
    (N'12859', N'Bắc Thuỵ Anh', N'Bac Thuy Anh', N'Xã Bắc Thuỵ Anh', N'Bac Thuy Anh Commune', N'bac_thuy_anh', N'06457', N'33', 4),
    (N'12862', N'Đông Thuỵ Anh', N'Dong Thuy Anh', N'Xã Đông Thuỵ Anh', N'Dong Thuy Anh Commune', N'dong_thuy_anh', N'06456', N'33', 4),
    (N'12865', N'Thuỵ Anh', N'Thuy Anh', N'Xã Thuỵ Anh', N'Thuy Anh Commune', N'thuy_anh', N'06455', N'33', 4),
    (N'12904', N'Nam Thuỵ Anh', N'Nam Thuy Anh', N'Xã Nam Thuỵ Anh', N'Nam Thuy Anh Commune', N'nam_thuy_anh', N'06459', N'33', 4),
    (N'12916', N'Bắc Thái Ninh', N'Bac Thai Ninh', N'Xã Bắc Thái Ninh', N'Bac Thai Ninh Commune', N'bac_thai_ninh', N'06462', N'33', 4),
    (N'12919', N'Tây Thái Ninh', N'Tay Thai Ninh', N'Xã Tây Thái Ninh', N'Tay Thai Ninh Commune', N'tay_thai_ninh', N'06463', N'33', 4),
    (N'12922', N'Thái Ninh', N'Thai Ninh', N'Xã Thái Ninh', N'Thai Ninh Commune', N'thai_ninh', N'06460', N'33', 4),
    (N'12943', N'Đông Thái Ninh', N'Dong Thai Ninh', N'Xã Đông Thái Ninh', N'Dong Thai Ninh Commune', N'dong_thai_ninh', N'06461', N'33', 4),
    (N'12961', N'Nam Thái Ninh', N'Nam Thai Ninh', N'Xã Nam Thái Ninh', N'Nam Thai Ninh Commune', N'nam_thai_ninh', N'06464', N'33', 4),
    (N'12970', N'Tiền Hải', N'Tien Hai', N'Xã Tiền Hải', N'Tien Hai Commune', N'tien_hai', N'06306', N'33', 4),
    (N'12988', N'Đông Tiền Hải', N'Dong Tien Hai', N'Xã Đông Tiền Hải', N'Dong Tien Hai Commune', N'dong_tien_hai', N'06341', N'33', 4),
    (N'13003', N'Đồng Châu', N'Dong Chau', N'Xã Đồng Châu', N'Dong Chau Commune', N'dong_chau', N'06344', N'33', 4),
    (N'13021', N'Ái Quốc', N'Ai Quoc', N'Xã Ái Quốc', N'Ai Quoc Commune', N'ai_quoc', N'06325', N'33', 4),
    (N'13039', N'Tây Tiền Hải', N'Tay Tien Hai', N'Xã Tây Tiền Hải', N'Tay Tien Hai Commune', N'tay_tien_hai', N'06342', N'33', 4),
    (N'13057', N'Nam Cường', N'Nam Cuong', N'Xã Nam Cường', N'Nam Cuong Commune', N'nam_cuong', N'06338', N'33', 4),
    (N'13063', N'Nam Tiền Hải', N'Nam Tien Hai', N'Xã Nam Tiền Hải', N'Nam Tien Hai Commune', N'nam_tien_hai', N'06343', N'33', 4),
    (N'13066', N'Hưng Phú', N'Hung Phu', N'Xã Hưng Phú', N'Hung Phu Commune', N'hung_phu', N'06345', N'33', 4),
    (N'13075', N'Kiến Xương', N'Kien Xuong', N'Xã Kiến Xương', N'Kien Xuong Commune', N'kien_xuong', N'06206', N'33', 4),
    (N'13093', N'Trà Giang', N'Tra Giang', N'Xã Trà Giang', N'Tra Giang Commune', N'tra_giang', N'06216', N'33', 4),
    (N'13096', N'Bình Nguyên', N'Binh Nguyen', N'Xã Bình Nguyên', N'Binh Nguyen Commune', N'binh_nguyen', N'06222', N'33', 4),
    (N'13120', N'Lê Lợi', N'Le Loi', N'Xã Lê Lợi', N'Le Loi Commune', N'le_loi', N'06213', N'33', 4),
    (N'13132', N'Quang Lịch', N'Quang Lich', N'Xã Quang Lịch', N'Quang Lich Commune', N'quang_lich', N'06224', N'33', 4),
    (N'13141', N'Vũ Quý', N'Vu Quy', N'Xã Vũ Quý', N'Vu Quy Commune', N'vu_quy', N'06227', N'33', 4),
    (N'13159', N'Hồng Vũ', N'Hong Vu', N'Xã Hồng Vũ', N'Hong Vu Commune', N'hong_vu', N'06229', N'33', 4),
    (N'13183', N'Bình Thanh', N'Binh Thanh', N'Xã Bình Thanh', N'Binh Thanh Commune', N'binh_thanh', N'06235', N'33', 4),
    (N'13186', N'Bình Định', N'Binh Dinh', N'Xã Bình Định', N'Binh Dinh Commune', N'binh_dinh', N'06237', N'33', 4),
    (N'13192', N'Vũ Thư', N'Vu Thu', N'Xã Vũ Thư', N'Vu Thu Commune', N'vu_thu', N'06906', N'33', 4),
    (N'13219', N'Vạn Xuân', N'Van Xuan', N'Xã Vạn Xuân', N'Van Xuan Commune', N'van_xuan', N'06940', N'33', 4),
    (N'13222', N'Thư Trì', N'Thu Tri', N'Xã Thư Trì', N'Thu Tri Commune', N'thu_tri', N'06936', N'33', 4),
    (N'13225', N'Thái Bình', N'Thai Binh', N'Phường Thái Bình', N'Thai Binh Ward', N'thai_binh', N'06125', N'33', 3),
    (N'13246', N'Tân Thuận', N'Tan Thuan', N'Xã Tân Thuận', N'Tan Thuan Commune', N'tan_thuan', N'06937', N'33', 4),
    (N'13264', N'Thư Vũ', N'Thu Vu', N'Xã Thư Vũ', N'Thu Vu Commune', N'thu_vu', N'06938', N'33', 4),
    (N'13279', N'Vũ Tiên', N'Vu Tien', N'Xã Vũ Tiên', N'Vu Tien Commune', N'vu_tien', N'06939', N'33', 4),
    (N'13285', N'Phủ Lý', N'Phu Ly', N'Phường Phủ Lý', N'Phu Ly Ward', N'phu_ly', N'18128', N'37', 3),
    (N'13291', N'Phù Vân', N'Phu Van', N'Phường Phù Vân', N'Phu Van Ward', N'phu_van', N'18113', N'37', 3),
    (N'13318', N'Châu Sơn', N'Chau Son', N'Phường Châu Sơn', N'Chau Son Ward', N'chau_son', N'18115', N'37', 3),
    (N'13324', N'Duy Tiên', N'Duy Tien', N'Phường Duy Tiên', N'Duy Tien Ward', N'duy_tien', N'18224', N'37', 3),
    (N'13330', N'Duy Tân', N'Duy Tan', N'Phường Duy Tân', N'Duy Tan Ward', N'duy_tan', N'18225', N'37', 3),
    (N'13336', N'Duy Hà', N'Duy Ha', N'Phường Duy Hà', N'Duy Ha Ward', N'duy_ha', N'18226', N'37', 3),
    (N'13348', N'Đồng Văn', N'Dong Van', N'Phường Đồng Văn', N'Dong Van Ward', N'dong_van', N'18216', N'37', 3),
    (N'13363', N'Tiên Sơn', N'Tien Son', N'Phường Tiên Sơn', N'Tien Son Ward', N'tien_son', N'18219', N'37', 3),
    (N'13366', N'Hà Nam', N'Ha Nam', N'Phường Hà Nam', N'Ha Nam Ward', N'ha_nam', N'18127', N'37', 3),
    (N'13384', N'Kim Bảng', N'Kim Bang', N'Phường Kim Bảng', N'Kim Bang Ward', N'kim_bang', N'18327', N'37', 3),
    (N'13393', N'Lê Hồ', N'Le Ho', N'Phường Lê Hồ', N'Le Ho Ward', N'le_ho', N'18313', N'37', 3),
    (N'13396', N'Nguyễn Úy', N'Nguyen Uy', N'Phường Nguyễn Úy', N'Nguyen Uy Ward', N'nguyen_uy', N'18314', N'37', 3),
    (N'13402', N'Kim Thanh', N'Kim Thanh', N'Phường Kim Thanh', N'Kim Thanh Ward', N'kim_thanh', N'18326', N'37', 3),
    (N'13420', N'Tam Chúc', N'Tam Chuc', N'Phường Tam Chúc', N'Tam Chuc Ward', N'tam_chuc', N'18324', N'37', 3),
    (N'13435', N'Lý Thường Kiệt', N'Ly Thuong Kiet', N'Phường Lý Thường Kiệt', N'Ly Thuong Kiet Ward', N'ly_thuong_kiet', N'18325', N'37', 3),
    (N'13444', N'Liêm Tuyền', N'Liem Tuyen', N'Phường Liêm Tuyền', N'Liem Tuyen Ward', N'liem_tuyen', N'18129', N'37', 3),
    (N'13456', N'Liêm Hà', N'Liem Ha', N'Xã Liêm Hà', N'Liem Ha Commune', N'liem_ha', N'18423', N'37', 4),
    (N'13474', N'Tân Thanh', N'Tan Thanh', N'Xã Tân Thanh', N'Tan Thanh Commune', N'tan_thanh', N'18421', N'37', 4),
    (N'13483', N'Thanh Bình', N'Thanh Binh', N'Xã Thanh Bình', N'Thanh Binh Commune', N'thanh_binh', N'18424', N'37', 4),
    (N'13489', N'Thanh Lâm', N'Thanh Lam', N'Xã Thanh Lâm', N'Thanh Lam Commune', N'thanh_lam', N'18425', N'37', 4),
    (N'13495', N'Thanh Liêm', N'Thanh Liem', N'Xã Thanh Liêm', N'Thanh Liem Commune', N'thanh_liem', N'18426', N'37', 4),
    (N'13501', N'Bình Mỹ', N'Binh My', N'Xã Bình Mỹ', N'Binh My Commune', N'binh_my', N'18506', N'37', 4),
    (N'13504', N'Bình Lục', N'Binh Luc', N'Xã Bình Lục', N'Binh Luc Commune', N'binh_luc', N'18525', N'37', 4),
    (N'13531', N'Bình Giang', N'Binh Giang', N'Xã Bình Giang', N'Binh Giang Commune', N'binh_giang', N'18526', N'37', 4),
    (N'13540', N'Bình An', N'Binh An', N'Xã Bình An', N'Binh An Commune', N'binh_an', N'18508', N'37', 4),
    (N'13558', N'Bình Sơn', N'Binh Son', N'Xã Bình Sơn', N'Binh Son Commune', N'binh_son', N'18527', N'37', 4),
    (N'13573', N'Lý Nhân', N'Ly Nhan', N'Xã Lý Nhân', N'Ly Nhan Commune', N'ly_nhan', N'18629', N'37', 4),
    (N'13579', N'Bắc Lý', N'Bac Ly', N'Xã Bắc Lý', N'Bac Ly Commune', N'bac_ly', N'18609', N'37', 4),
    (N'13591', N'Nam Xang', N'Nam Xang', N'Xã Nam Xang', N'Nam Xang Commune', N'nam_xang', N'18630', N'37', 4),
    (N'13594', N'Trần Thương', N'Tran Thuong', N'Xã Trần Thương', N'Tran Thuong Commune', N'tran_thuong', N'18631', N'37', 4),
    (N'13597', N'Vĩnh Trụ', N'Vinh Tru', N'Xã Vĩnh Trụ', N'Vinh Tru Commune', N'vinh_tru', N'18606', N'37', 4),
    (N'13609', N'Nhân Hà', N'Nhan Ha', N'Xã Nhân Hà', N'Nhan Ha Commune', N'nhan_ha', N'18632', N'37', 4),
    (N'13627', N'Nam Lý', N'Nam Ly', N'Xã Nam Lý', N'Nam Ly Commune', N'nam_ly', N'18633', N'37', 4),
    (N'13669', N'Nam Định', N'Nam Dinh', N'Phường Nam Định', N'Nam Dinh Ward', N'nam_dinh', N'07131', N'37', 3),
    (N'13684', N'Thiên Trường', N'Thien Truong', N'Phường Thiên Trường', N'Thien Truong Ward', N'thien_truong', N'07139', N'37', 3),
    (N'13693', N'Đông A', N'Dong A', N'Phường Đông A', N'Dong A Ward', N'dong_a', N'07133', N'37', 3),
    (N'13699', N'Thành Nam', N'Thanh Nam', N'Phường Thành Nam', N'Thanh Nam Ward', N'thanh_nam', N'07135', N'37', 3),
    (N'13708', N'Mỹ Lộc', N'My Loc', N'Phường Mỹ Lộc', N'My Loc Ward', N'my_loc', N'07137', N'37', 3),
    (N'13741', N'Vụ Bản', N'Vu Ban', N'Xã Vụ Bản', N'Vu Ban Commune', N'vu_ban', N'07274', N'37', 4),
    (N'13750', N'Minh Tân', N'Minh Tan', N'Xã Minh Tân', N'Minh Tan Commune', N'minh_tan', N'07272', N'37', 4),
    (N'13753', N'Hiển Khánh', N'Hien Khanh', N'Xã Hiển Khánh', N'Hien Khanh Commune', N'hien_khanh', N'07268', N'37', 4),
    (N'13777', N'Trường Thi', N'Truong Thi', N'Phường Trường Thi', N'Truong Thi Ward', N'truong_thi', N'07119', N'37', 3),
    (N'13786', N'Liên Minh', N'Lien Minh', N'Xã Liên Minh', N'Lien Minh Commune', N'lien_minh', N'07258', N'37', 4),
    (N'13795', N'Ý Yên', N'Y Yen', N'Xã Ý Yên', N'Y Yen Commune', N'y_yen', N'07338', N'37', 4),
    (N'13807', N'Tân Minh', N'Tan Minh', N'Xã Tân Minh', N'Tan Minh Commune', N'tan_minh', N'07309', N'37', 4),
    (N'13822', N'Phong Doanh', N'Phong Doanh', N'Xã Phong Doanh', N'Phong Doanh Commune', N'phong_doanh', N'07341', N'37', 4),
    (N'13834', N'Vũ Dương', N'Vu Duong', N'Xã Vũ Dương', N'Vu Duong Commune', N'vu_duong', N'07340', N'37', 4),
    (N'13864', N'Vạn Thắng', N'Van Thang', N'Xã Vạn Thắng', N'Van Thang Commune', N'van_thang', N'07339', N'37', 4),
    (N'13870', N'Yên Cường', N'Yen Cuong', N'Xã Yên Cường', N'Yen Cuong Commune', N'yen_cuong', N'07331', N'37', 4),
    (N'13879', N'Yên Đồng', N'Yen Dong', N'Xã Yên Đồng', N'Yen Dong Commune', N'yen_dong', N'07328', N'37', 4),
    (N'13891', N'Nghĩa Hưng', N'Nghia Hung', N'Xã Nghĩa Hưng', N'Nghia Hung Commune', N'nghia_hung', N'07431', N'37', 4),
    (N'13894', N'Rạng Đông', N'Rang Dong', N'Xã Rạng Đông', N'Rang Dong Commune', N'rang_dong', N'07421', N'37', 4),
    (N'13900', N'Đồng Thịnh', N'Dong Thinh', N'Xã Đồng Thịnh', N'Dong Thinh Commune', N'dong_thinh', N'07408', N'37', 4),
    (N'13918', N'Nghĩa Sơn', N'Nghia Son', N'Xã Nghĩa Sơn', N'Nghia Son Commune', N'nghia_son', N'07414', N'37', 4),
    (N'13927', N'Hồng Phong', N'Hong Phong', N'Xã Hồng Phong', N'Hong Phong Commune', N'hong_phong', N'07432', N'37', 4),
    (N'13939', N'Quỹ Nhất', N'Quy Nhat', N'Xã Quỹ Nhất', N'Quy Nhat Commune', N'quy_nhat', N'07417', N'37', 4),
    (N'13957', N'Nghĩa Lâm', N'Nghia Lam', N'Xã Nghĩa Lâm', N'Nghia Lam Commune', N'nghia_lam', N'07423', N'37', 4),
    (N'13966', N'Nam Trực', N'Nam Truc', N'Xã Nam Trực', N'Nam Truc Commune', N'nam_truc', N'07526', N'37', 4),
    (N'13972', N'Vị Khê', N'Vi Khe', N'Phường Vị Khê', N'Vi Khe Ward', N'vi_khe', N'07134', N'37', 3),
    (N'13984', N'Hồng Quang', N'Hong Quang', N'Phường Hồng Quang', N'Hong Quang Ward', N'hong_quang', N'07515', N'37', 3),
    (N'13987', N'Nam Hồng', N'Nam Hong', N'Xã Nam Hồng', N'Nam Hong Commune', N'nam_hong', N'07509', N'37', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'14005', N'Nam Ninh', N'Nam Ninh', N'Xã Nam Ninh', N'Nam Ninh Commune', N'nam_ninh', N'07529', N'37', 4),
    (N'14011', N'Nam Minh', N'Nam Minh', N'Xã Nam Minh', N'Nam Minh Commune', N'nam_minh', N'07527', N'37', 4),
    (N'14014', N'Nam Đồng', N'Nam Dong', N'Xã Nam Đồng', N'Nam Dong Commune', N'nam_dong', N'07528', N'37', 4),
    (N'14026', N'Cổ Lễ', N'Co Le', N'Xã Cổ Lễ', N'Co Le Commune', N'co_le', N'07606', N'37', 4),
    (N'14038', N'Ninh Giang', N'Ninh Giang', N'Xã Ninh Giang', N'Ninh Giang Commune', N'ninh_giang', N'07627', N'37', 4),
    (N'14053', N'Trực Ninh', N'Truc Ninh', N'Xã Trực Ninh', N'Truc Ninh Commune', N'truc_ninh', N'07628', N'37', 4),
    (N'14056', N'Cát Thành', N'Cat Thanh', N'Xã Cát Thành', N'Cat Thanh Commune', N'cat_thanh', N'07622', N'37', 4),
    (N'14062', N'Quang Hưng', N'Quang Hung', N'Xã Quang Hưng', N'Quang Hung Commune', N'quang_hung', N'07629', N'37', 4),
    (N'14071', N'Minh Thái', N'Minh Thai', N'Xã Minh Thái', N'Minh Thai Commune', N'minh_thai', N'07630', N'37', 4),
    (N'14077', N'Ninh Cường', N'Ninh Cuong', N'Xã Ninh Cường', N'Ninh Cuong Commune', N'ninh_cuong', N'07617', N'37', 4),
    (N'14089', N'Xuân Trường', N'Xuan Truong', N'Xã Xuân Trường', N'Xuan Truong Commune', N'xuan_truong', N'07706', N'37', 4),
    (N'14095', N'Xuân Hồng', N'Xuan Hong', N'Xã Xuân Hồng', N'Xuan Hong Commune', N'xuan_hong', N'07721', N'37', 4),
    (N'14104', N'Xuân Giang', N'Xuan Giang', N'Xã Xuân Giang', N'Xuan Giang Commune', N'xuan_giang', N'07716', N'37', 4),
    (N'14122', N'Xuân Hưng', N'Xuan Hung', N'Xã Xuân Hưng', N'Xuan Hung Commune', N'xuan_hung', N'07726', N'37', 4),
    (N'14161', N'Giao Minh', N'Giao Minh', N'Xã Giao Minh', N'Giao Minh Commune', N'giao_minh', N'07828', N'37', 4),
    (N'14167', N'Giao Thuỷ', N'Giao Thuy', N'Xã Giao Thuỷ', N'Giao Thuy Commune', N'giao_thuy', N'07806', N'37', 4),
    (N'14179', N'Giao Hưng', N'Giao Hung', N'Xã Giao Hưng', N'Giao Hung Commune', N'giao_hung', N'07831', N'37', 4),
    (N'14182', N'Giao Hoà', N'Giao Hoa', N'Xã Giao Hoà', N'Giao Hoa Commune', N'giao_hoa', N'07829', N'37', 4),
    (N'14194', N'Giao Bình', N'Giao Binh', N'Xã Giao Bình', N'Giao Binh Commune', N'giao_binh', N'07832', N'37', 4),
    (N'14203', N'Giao Phúc', N'Giao Phuc', N'Xã Giao Phúc', N'Giao Phuc Commune', N'giao_phuc', N'07830', N'37', 4),
    (N'14212', N'Giao Ninh', N'Giao Ninh', N'Xã Giao Ninh', N'Giao Ninh Commune', N'giao_ninh', N'07833', N'37', 4),
    (N'14215', N'Hải Hậu', N'Hai Hau', N'Xã Hải Hậu', N'Hai Hau Commune', N'hai_hau', N'07941', N'37', 4),
    (N'14218', N'Hải Tiến', N'Hai Tien', N'Xã Hải Tiến', N'Hai Tien Commune', N'hai_tien', N'07942', N'37', 4),
    (N'14221', N'Hải Thịnh', N'Hai Thinh', N'Xã Hải Thịnh', N'Hai Thinh Commune', N'hai_thinh', N'07943', N'37', 4),
    (N'14236', N'Hải Anh', N'Hai Anh', N'Xã Hải Anh', N'Hai Anh Commune', N'hai_anh', N'07915', N'37', 4),
    (N'14248', N'Hải Hưng', N'Hai Hung', N'Xã Hải Hưng', N'Hai Hung Commune', N'hai_hung', N'07912', N'37', 4),
    (N'14281', N'Hải An', N'Hai An', N'Xã Hải An', N'Hai An Commune', N'hai_an', N'07920', N'37', 4),
    (N'14287', N'Hải Quang', N'Hai Quang', N'Xã Hải Quang', N'Hai Quang Commune', N'hai_quang', N'07937', N'37', 4),
    (N'14308', N'Hải Xuân', N'Hai Xuan', N'Xã Hải Xuân', N'Hai Xuan Commune', N'hai_xuan', N'07929', N'37', 4),
    (N'14329', N'Hoa Lư', N'Hoa Lu', N'Phường Hoa Lư', N'Hoa Lu Ward', N'hoa_lu', N'08120', N'37', 3),
    (N'14359', N'Nam Hoa Lư', N'Nam Hoa Lu', N'Phường Nam Hoa Lư', N'Nam Hoa Lu Ward', N'nam_hoa_lu', N'08123', N'37', 3),
    (N'14362', N'Tam Điệp', N'Tam Diep', N'Phường Tam Điệp', N'Tam Diep Ward', N'tam_diep', N'08515', N'37', 3),
    (N'14365', N'Trung Sơn', N'Trung Son', N'Phường Trung Sơn', N'Trung Son Ward', N'trung_son', N'08507', N'37', 3),
    (N'14371', N'Yên Sơn', N'Yen Son', N'Phường Yên Sơn', N'Yen Son Ward', N'yen_son', N'08510', N'37', 3),
    (N'14389', N'Gia Lâm', N'Gia Lam', N'Xã Gia Lâm', N'Gia Lam Commune', N'gia_lam', N'08412', N'37', 4),
    (N'14401', N'Gia Tường', N'Gia Tuong', N'Xã Gia Tường', N'Gia Tuong Commune', N'gia_tuong', N'08410', N'37', 4),
    (N'14404', N'Cúc Phương', N'Cuc Phuong', N'Xã Cúc Phương', N'Cuc Phuong Commune', N'cuc_phuong', N'08429', N'37', 4),
    (N'14407', N'Phú Sơn', N'Phu Son', N'Xã Phú Sơn', N'Phu Son Commune', N'phu_son', N'08416', N'37', 4),
    (N'14428', N'Nho Quan', N'Nho Quan', N'Xã Nho Quan', N'Nho Quan Commune', N'nho_quan', N'08406', N'37', 4),
    (N'14434', N'Thanh Sơn', N'Thanh Son', N'Xã Thanh Sơn', N'Thanh Son Commune', N'thanh_son', N'08421', N'37', 4),
    (N'14452', N'Quỳnh Lưu', N'Quynh Luu', N'Xã Quỳnh Lưu', N'Quynh Luu Commune', N'quynh_luu', N'08425', N'37', 4),
    (N'14458', N'Phú Long', N'Phu Long', N'Xã Phú Long', N'Phu Long Commune', N'phu_long', N'08431', N'37', 4),
    (N'14464', N'Gia Viễn', N'Gia Vien', N'Xã Gia Viễn', N'Gia Vien Commune', N'gia_vien', N'08327', N'37', 4),
    (N'14482', N'Gia Hưng', N'Gia Hung', N'Xã Gia Hưng', N'Gia Hung Commune', N'gia_hung', N'08312', N'37', 4),
    (N'14488', N'Gia Vân', N'Gia Van', N'Xã Gia Vân', N'Gia Van Commune', N'gia_van', N'08310', N'37', 4),
    (N'14494', N'Gia Trấn', N'Gia Tran', N'Xã Gia Trấn', N'Gia Tran Commune', N'gia_tran', N'08308', N'37', 4),
    (N'14500', N'Đại Hoàng', N'Dai Hoang', N'Xã Đại Hoàng', N'Dai Hoang Commune', N'dai_hoang', N'08328', N'37', 4),
    (N'14524', N'Gia Phong', N'Gia Phong', N'Xã Gia Phong', N'Gia Phong Commune', N'gia_phong', N'08325', N'37', 4),
    (N'14533', N'Tây Hoa Lư', N'Tay Hoa Lu', N'Phường Tây Hoa Lư', N'Tay Hoa Lu Ward', N'tay_hoa_lu', N'08122', N'37', 3),
    (N'14560', N'Yên Khánh', N'Yen Khanh', N'Xã Yên Khánh', N'Yen Khanh Commune', N'yen_khanh', N'08825', N'37', 4),
    (N'14563', N'Khánh Thiện', N'Khanh Thien', N'Xã Khánh Thiện', N'Khanh Thien Commune', N'khanh_thien', N'08808', N'37', 4),
    (N'14566', N'Đông Hoa Lư', N'Dong Hoa Lu', N'Phường Đông Hoa Lư', N'Dong Hoa Lu Ward', N'dong_hoa_lu', N'08121', N'37', 3),
    (N'14608', N'Khánh Trung', N'Khanh Trung', N'Xã Khánh Trung', N'Khanh Trung Commune', N'khanh_trung', N'08818', N'37', 4),
    (N'14611', N'Khánh Nhạc', N'Khanh Nhac', N'Xã Khánh Nhạc', N'Khanh Nhac Commune', N'khanh_nhac', N'08821', N'37', 4),
    (N'14614', N'Khánh Hội', N'Khanh Hoi', N'Xã Khánh Hội', N'Khanh Hoi Commune', N'khanh_hoi', N'08819', N'37', 4),
    (N'14620', N'Phát Diệm', N'Phat Diem', N'Xã Phát Diệm', N'Phat Diem Commune', N'phat_diem', N'08706', N'37', 4),
    (N'14623', N'Bình Minh', N'Binh Minh', N'Xã Bình Minh', N'Binh Minh Commune', N'binh_minh', N'08732', N'37', 4),
    (N'14638', N'Kim Sơn', N'Kim Son', N'Xã Kim Sơn', N'Kim Son Commune', N'kim_son', N'08733', N'37', 4),
    (N'14647', N'Quang Thiện', N'Quang Thien', N'Xã Quang Thiện', N'Quang Thien Commune', N'quang_thien', N'08708', N'37', 4),
    (N'14653', N'Chất Bình', N'Chat Binh', N'Xã Chất Bình', N'Chat Binh Commune', N'chat_binh', N'08713', N'37', 4),
    (N'14674', N'Lai Thành', N'Lai Thanh', N'Xã Lai Thành', N'Lai Thanh Commune', N'lai_thanh', N'08723', N'37', 4),
    (N'14677', N'Định Hoá', N'Dinh Hoa', N'Xã Định Hoá', N'Dinh Hoa Commune', N'dinh_hoa', N'08724', N'37', 4),
    (N'14698', N'Kim Đông', N'Kim Dong', N'Xã Kim Đông', N'Kim Dong Commune', N'kim_dong', N'08731', N'37', 4),
    (N'14701', N'Yên Mô', N'Yen Mo', N'Xã Yên Mô', N'Yen Mo Commune', N'yen_mo', N'08623', N'37', 4),
    (N'14725', N'Yên Thắng', N'Yen Thang', N'Phường Yên Thắng', N'Yen Thang Ward', N'yen_thang', N'08124', N'37', 3),
    (N'14728', N'Yên Từ', N'Yen Tu', N'Xã Yên Từ', N'Yen Tu Commune', N'yen_tu', N'08615', N'37', 4),
    (N'14743', N'Yên Mạc', N'Yen Mac', N'Xã Yên Mạc', N'Yen Mac Commune', N'yen_mac', N'08619', N'37', 4),
    (N'14746', N'Đồng Thái', N'Dong Thai', N'Xã Đồng Thái', N'Dong Thai Commune', N'dong_thai', N'08624', N'37', 4),
    (N'14758', N'Hàm Rồng', N'Ham Rong', N'Phường Hàm Rồng', N'Ham Rong Ward', N'ham_rong', N'40106', N'38', 3),
    (N'14797', N'Hạc Thành', N'Hac Thanh', N'Phường Hạc Thành', N'Hac Thanh Ward', N'hac_thanh', N'40143', N'38', 3),
    (N'14812', N'Bỉm Sơn', N'Bim Son', N'Phường Bỉm Sơn', N'Bim Son Ward', N'bim_son', N'40714', N'38', 3),
    (N'14818', N'Quang Trung', N'Quang Trung', N'Phường Quang Trung', N'Quang Trung Ward', N'quang_trung', N'40710', N'38', 3),
    (N'14845', N'Mường Lát', N'Muong Lat', N'Xã Mường Lát', N'Muong Lat Commune', N'muong_lat', N'42106', N'38', 4),
    (N'14848', N'Tam Chung', N'Tam Chung', N'Xã Tam Chung', N'Tam Chung Commune', N'tam_chung', N'42109', N'38', 4),
    (N'14854', N'Mường Lý', N'Muong Ly', N'Xã Mường Lý', N'Muong Ly Commune', N'muong_ly', N'42108', N'38', 4),
    (N'14857', N'Trung Lý', N'Trung Ly', N'Xã Trung Lý', N'Trung Ly Commune', N'trung_ly', N'42107', N'38', 4),
    (N'14860', N'Quang Chiểu', N'Quang Chieu', N'Xã Quang Chiểu', N'Quang Chieu Commune', N'quang_chieu', N'42113', N'38', 4),
    (N'14863', N'Pù Nhi', N'Pu Nhi', N'Xã Pù Nhi', N'Pu Nhi Commune', N'pu_nhi', N'42112', N'38', 4),
    (N'14864', N'Nhi Sơn', N'Nhi Son', N'Xã Nhi Sơn', N'Nhi Son Commune', N'nhi_son', N'42111', N'38', 4),
    (N'14866', N'Mường Chanh', N'Muong Chanh', N'Xã Mường Chanh', N'Muong Chanh Commune', N'muong_chanh', N'42114', N'38', 4),
    (N'14869', N'Hồi Xuân', N'Hoi Xuan', N'Xã Hồi Xuân', N'Hoi Xuan Commune', N'hoi_xuan', N'41906', N'38', 4),
    (N'14872', N'Trung Thành', N'Trung Thanh', N'Xã Trung Thành', N'Trung Thanh Commune', N'trung_thanh', N'41921', N'38', 4),
    (N'14875', N'Trung Sơn', N'Trung Son', N'Xã Trung Sơn', N'Trung Son Commune', N'trung_son', N'41923', N'38', 4),
    (N'14878', N'Phú Lệ', N'Phu Le', N'Xã Phú Lệ', N'Phu Le Commune', N'phu_le', N'41918', N'38', 4),
    (N'14890', N'Phú Xuân', N'Phu Xuan', N'Xã Phú Xuân', N'Phu Xuan Commune', N'phu_xuan', N'41917', N'38', 4),
    (N'14896', N'Hiền Kiệt', N'Hien Kiet', N'Xã Hiền Kiệt', N'Hien Kiet Commune', N'hien_kiet', N'41913', N'38', 4),
    (N'14902', N'Nam Xuân', N'Nam Xuan', N'Xã Nam Xuân', N'Nam Xuan Commune', N'nam_xuan', N'41910', N'38', 4),
    (N'14908', N'Thiên Phủ', N'Thien Phu', N'Xã Thiên Phủ', N'Thien Phu Commune', N'thien_phu', N'41912', N'38', 4),
    (N'14923', N'Bá Thước', N'Ba Thuoc', N'Xã Bá Thước', N'Ba Thuoc Commune', N'ba_thuoc', N'41429', N'38', 4),
    (N'14932', N'Điền Quang', N'Dien Quang', N'Xã Điền Quang', N'Dien Quang Commune', N'dien_quang', N'41424', N'38', 4),
    (N'14950', N'Điền Lư', N'Dien Lu', N'Xã Điền Lư', N'Dien Lu Commune', N'dien_lu', N'41419', N'38', 4),
    (N'14953', N'Quý Lương', N'Quy Luong', N'Xã Quý Lương', N'Quy Luong Commune', N'quy_luong', N'41430', N'38', 4),
    (N'14956', N'Pù Luông', N'Pu Luong', N'Xã Pù Luông', N'Pu Luong Commune', N'pu_luong', N'41431', N'38', 4),
    (N'14959', N'Cổ Lũng', N'Co Lung', N'Xã Cổ Lũng', N'Co Lung Commune', N'co_lung', N'41412', N'38', 4),
    (N'14974', N'Văn Nho', N'Van Nho', N'Xã Văn Nho', N'Van Nho Commune', N'van_nho', N'41428', N'38', 4),
    (N'14980', N'Thiết Ống', N'Thiet Ong', N'Xã Thiết Ống', N'Thiet Ong Commune', N'thiet_ong', N'41425', N'38', 4),
    (N'15001', N'Trung Hạ', N'Trung Ha', N'Xã Trung Hạ', N'Trung Ha Commune', N'trung_ha', N'42009', N'38', 4),
    (N'15007', N'Tam Thanh', N'Tam Thanh', N'Xã Tam Thanh', N'Tam Thanh Commune', N'tam_thanh', N'42014', N'38', 4),
    (N'15010', N'Sơn Thuỷ', N'Son Thuy', N'Xã Sơn Thuỷ', N'Son Thuy Commune', N'son_thuy', N'42018', N'38', 4),
    (N'15013', N'Na Mèo', N'Na Meo', N'Xã Na Mèo', N'Na Meo Commune', N'na_meo', N'42017', N'38', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'15016', N'Quan Sơn', N'Quan Son', N'Xã Quan Sơn', N'Quan Son Commune', N'quan_son', N'42019', N'38', 4),
    (N'15019', N'Tam Lư', N'Tam Lu', N'Xã Tam Lư', N'Tam Lu Commune', N'tam_lu', N'42012', N'38', 4),
    (N'15022', N'Sơn Điện', N'Son Dien', N'Xã Sơn Điện', N'Son Dien Commune', N'son_dien', N'42015', N'38', 4),
    (N'15025', N'Mường Mìn', N'Muong Min', N'Xã Mường Mìn', N'Muong Min Commune', N'muong_min', N'42016', N'38', 4),
    (N'15031', N'Yên Khương', N'Yen Khuong', N'Xã Yên Khương', N'Yen Khuong Commune', N'yen_khuong', N'41812', N'38', 4),
    (N'15034', N'Yên Thắng', N'Yen Thang', N'Xã Yên Thắng', N'Yen Thang Commune', N'yen_thang', N'41813', N'38', 4),
    (N'15043', N'Giao An', N'Giao An', N'Xã Giao An', N'Giao An Commune', N'giao_an', N'41815', N'38', 4),
    (N'15049', N'Văn Phú', N'Van Phu', N'Xã Văn Phú', N'Van Phu Commune', N'van_phu', N'41818', N'38', 4),
    (N'15055', N'Linh Sơn', N'Linh Son', N'Xã Linh Sơn', N'Linh Son Commune', N'linh_son', N'41817', N'38', 4),
    (N'15058', N'Đồng Lương', N'Dong Luong', N'Xã Đồng Lương', N'Dong Luong Commune', N'dong_luong', N'41807', N'38', 4),
    (N'15061', N'Ngọc Lặc', N'Ngoc Lac', N'Xã Ngọc Lặc', N'Ngoc Lac Commune', N'ngoc_lac', N'41706', N'38', 4),
    (N'15085', N'Thạch Lập', N'Thach Lap', N'Xã Thạch Lập', N'Thach Lap Commune', N'thach_lap', N'41716', N'38', 4),
    (N'15091', N'Ngọc Liên', N'Ngoc Lien', N'Xã Ngọc Liên', N'Ngoc Lien Commune', N'ngoc_lien', N'41712', N'38', 4),
    (N'15106', N'Nguyệt Ấn', N'Nguyet An', N'Xã Nguyệt Ấn', N'Nguyet An Commune', N'nguyet_an', N'41723', N'38', 4),
    (N'15112', N'Kiên Thọ', N'Kien Tho', N'Xã Kiên Thọ', N'Kien Tho Commune', N'kien_tho', N'41727', N'38', 4),
    (N'15124', N'Minh Sơn', N'Minh Son', N'Xã Minh Sơn', N'Minh Son Commune', N'minh_son', N'41720', N'38', 4),
    (N'15127', N'Cẩm Thuỷ', N'Cam Thuy', N'Xã Cẩm Thuỷ', N'Cam Thuy Commune', N'cam_thuy', N'41326', N'38', 4),
    (N'15142', N'Cẩm Thạch', N'Cam Thach', N'Xã Cẩm Thạch', N'Cam Thach Commune', N'cam_thach', N'41314', N'38', 4),
    (N'15148', N'Cẩm Tú', N'Cam Tu', N'Xã Cẩm Tú', N'Cam Tu Commune', N'cam_tu', N'41309', N'38', 4),
    (N'15163', N'Cẩm Vân', N'Cam Van', N'Xã Cẩm Vân', N'Cam Van Commune', N'cam_van', N'41325', N'38', 4),
    (N'15178', N'Cẩm Tân', N'Cam Tan', N'Xã Cẩm Tân', N'Cam Tan Commune', N'cam_tan', N'41323', N'38', 4),
    (N'15187', N'Kim Tân', N'Kim Tan', N'Xã Kim Tân', N'Kim Tan Commune', N'kim_tan', N'41206', N'38', 4),
    (N'15190', N'Vân Du', N'Van Du', N'Xã Vân Du', N'Van Du Commune', N'van_du', N'41207', N'38', 4),
    (N'15199', N'Thạch Quảng', N'Thach Quang', N'Xã Thạch Quảng', N'Thach Quang Commune', N'thach_quang', N'41218', N'38', 4),
    (N'15211', N'Thạch Bình', N'Thach Binh', N'Xã Thạch Bình', N'Thach Binh Commune', N'thach_binh', N'41221', N'38', 4),
    (N'15229', N'Thành Vinh', N'Thanh Vinh', N'Xã Thành Vinh', N'Thanh Vinh Commune', N'thanh_vinh', N'41213', N'38', 4),
    (N'15250', N'Ngọc Trạo', N'Ngoc Trao', N'Xã Ngọc Trạo', N'Ngoc Trao Commune', N'ngoc_trao', N'41233', N'38', 4),
    (N'15271', N'Hà Trung', N'Ha Trung', N'Xã Hà Trung', N'Ha Trung Commune', N'ha_trung', N'40606', N'38', 4),
    (N'15274', N'Hà Long', N'Ha Long', N'Xã Hà Long', N'Ha Long Commune', N'ha_long', N'40623', N'38', 4),
    (N'15286', N'Hoạt Giang', N'Hoat Giang', N'Xã Hoạt Giang', N'Hoat Giang Commune', N'hoat_giang', N'40610', N'38', 4),
    (N'15298', N'Lĩnh Toại', N'Linh Toai', N'Xã Lĩnh Toại', N'Linh Toai Commune', N'linh_toai', N'40618', N'38', 4),
    (N'15316', N'Tống Sơn', N'Tong Son', N'Xã Tống Sơn', N'Tong Son Commune', N'tong_son', N'40631', N'38', 4),
    (N'15349', N'Vĩnh Lộc', N'Vinh Loc', N'Xã Vĩnh Lộc', N'Vinh Loc Commune', N'vinh_loc', N'41106', N'38', 4),
    (N'15361', N'Tây Đô', N'Tay Do', N'Xã Tây Đô', N'Tay Do Commune', N'tay_do', N'41122', N'38', 4),
    (N'15382', N'Biện Thượng', N'Bien Thuong', N'Xã Biện Thượng', N'Bien Thuong Commune', N'bien_thuong', N'41123', N'38', 4),
    (N'15409', N'Yên Phú', N'Yen Phu', N'Xã Yên Phú', N'Yen Phu Commune', N'yen_phu', N'41027', N'38', 4),
    (N'15412', N'Quý Lộc', N'Quy Loc', N'Xã Quý Lộc', N'Quy Loc Commune', N'quy_loc', N'41032', N'38', 4),
    (N'15421', N'Yên Trường', N'Yen Truong', N'Xã Yên Trường', N'Yen Truong Commune', N'yen_truong', N'41025', N'38', 4),
    (N'15442', N'Yên Ninh', N'Yen Ninh', N'Xã Yên Ninh', N'Yen Ninh Commune', N'yen_ninh', N'41020', N'38', 4),
    (N'15448', N'Định Hoà', N'Dinh Hoa', N'Xã Định Hoà', N'Dinh Hoa Commune', N'dinh_hoa', N'41015', N'38', 4),
    (N'15457', N'Định Tân', N'Dinh Tan', N'Xã Định Tân', N'Dinh Tan Commune', N'dinh_tan', N'41009', N'38', 4),
    (N'15469', N'Yên Định', N'Yen Dinh', N'Xã Yên Định', N'Yen Dinh Commune', N'yen_dinh', N'41035', N'38', 4),
    (N'15499', N'Thọ Xuân', N'Tho Xuan', N'Xã Thọ Xuân', N'Tho Xuan Commune', N'tho_xuan', N'41606', N'38', 4),
    (N'15505', N'Thọ Long', N'Tho Long', N'Xã Thọ Long', N'Tho Long Commune', N'tho_long', N'41647', N'38', 4),
    (N'15520', N'Xuân Hoà', N'Xuan Hoa', N'Xã Xuân Hoà', N'Xuan Hoa Commune', N'xuan_hoa', N'41613', N'38', 4),
    (N'15544', N'Lam Sơn', N'Lam Son', N'Xã Lam Sơn', N'Lam Son Commune', N'lam_son', N'41628', N'38', 4),
    (N'15553', N'Sao Vàng', N'Sao Vang', N'Xã Sao Vàng', N'Sao Vang Commune', N'sao_vang', N'41629', N'38', 4),
    (N'15568', N'Thọ Lập', N'Tho Lap', N'Xã Thọ Lập', N'Tho Lap Commune', N'tho_lap', N'41621', N'38', 4),
    (N'15574', N'Xuân Tín', N'Xuan Tin', N'Xã Xuân Tín', N'Xuan Tin Commune', N'xuan_tin', N'41620', N'38', 4),
    (N'15592', N'Xuân Lập', N'Xuan Lap', N'Xã Xuân Lập', N'Xuan Lap Commune', N'xuan_lap', N'41616', N'38', 4),
    (N'15607', N'Bát Mọt', N'Bat Mot', N'Xã Bát Mọt', N'Bat Mot Commune', N'bat_mot', N'42212', N'38', 4),
    (N'15610', N'Yên Nhân', N'Yen Nhan', N'Xã Yên Nhân', N'Yen Nhan Commune', N'yen_nhan', N'42211', N'38', 4),
    (N'15622', N'Vạn Xuân', N'Van Xuan', N'Xã Vạn Xuân', N'Van Xuan Commune', N'van_xuan', N'42213', N'38', 4),
    (N'15628', N'Lương Sơn', N'Luong Son', N'Xã Lương Sơn', N'Luong Son Commune', N'luong_son', N'42210', N'38', 4),
    (N'15634', N'Luận Thành', N'Luan Thanh', N'Xã Luận Thành', N'Luan Thanh Commune', N'luan_thanh', N'42220', N'38', 4),
    (N'15643', N'Thắng Lộc', N'Thang Loc', N'Xã Thắng Lộc', N'Thang Loc Commune', N'thang_loc', N'42223', N'38', 4),
    (N'15646', N'Thường Xuân', N'Thuong Xuan', N'Xã Thường Xuân', N'Thuong Xuan Commune', N'thuong_xuan', N'42206', N'38', 4),
    (N'15658', N'Xuân Chinh', N'Xuan Chinh', N'Xã Xuân Chinh', N'Xuan Chinh Commune', N'xuan_chinh', N'42217', N'38', 4),
    (N'15661', N'Tân Thành', N'Tan Thanh', N'Xã Tân Thành', N'Tan Thanh Commune', N'tan_thanh', N'42221', N'38', 4),
    (N'15664', N'Triệu Sơn', N'Trieu Son', N'Xã Triệu Sơn', N'Trieu Son Commune', N'trieu_son', N'41506', N'38', 4),
    (N'15667', N'Thọ Bình', N'Tho Binh', N'Xã Thọ Bình', N'Tho Binh Commune', N'tho_binh', N'41524', N'38', 4),
    (N'15682', N'Hợp Tiến', N'Hop Tien', N'Xã Hợp Tiến', N'Hop Tien Commune', N'hop_tien', N'41526', N'38', 4),
    (N'15715', N'Tân Ninh', N'Tan Ninh', N'Xã Tân Ninh', N'Tan Ninh Commune', N'tan_ninh', N'41542', N'38', 4),
    (N'15724', N'Đồng Tiến', N'Dong Tien', N'Xã Đồng Tiến', N'Dong Tien Commune', N'dong_tien', N'41540', N'38', 4),
    (N'15754', N'Thọ Ngọc', N'Tho Ngoc', N'Xã Thọ Ngọc', N'Tho Ngoc Commune', N'tho_ngoc', N'41519', N'38', 4),
    (N'15763', N'Thọ Phú', N'Tho Phu', N'Xã Thọ Phú', N'Tho Phu Commune', N'tho_phu', N'41513', N'38', 4),
    (N'15766', N'An Nông', N'An Nong', N'Xã An Nông', N'An Nong Commune', N'an_nong', N'41532', N'38', 4),
    (N'15772', N'Thiệu Hoá', N'Thieu Hoa', N'Xã Thiệu Hoá', N'Thieu Hoa Commune', N'thieu_hoa', N'40934', N'38', 4),
    (N'15778', N'Thiệu Tiến', N'Thieu Tien', N'Xã Thiệu Tiến', N'Thieu Tien Commune', N'thieu_tien', N'40921', N'38', 4),
    (N'15796', N'Thiệu Quang', N'Thieu Quang', N'Xã Thiệu Quang', N'Thieu Quang Commune', N'thieu_quang', N'40911', N'38', 4),
    (N'15820', N'Thiệu Toán', N'Thieu Toan', N'Xã Thiệu Toán', N'Thieu Toan Commune', N'thieu_toan', N'40922', N'38', 4),
    (N'15835', N'Thiệu Trung', N'Thieu Trung', N'Xã Thiệu Trung', N'Thieu Trung Commune', N'thieu_trung', N'40931', N'38', 4),
    (N'15853', N'Đông Tiến', N'Dong Tien', N'Phường Đông Tiến', N'Dong Tien Ward', N'dong_tien', N'40807', N'38', 3),
    (N'15865', N'Hoằng Hoá', N'Hoang Hoa', N'Xã Hoằng Hoá', N'Hoang Hoa Commune', N'hoang_hoa', N'40349', N'38', 4),
    (N'15880', N'Hoằng Giang', N'Hoang Giang', N'Xã Hoằng Giang', N'Hoang Giang Commune', N'hoang_giang', N'40332', N'38', 4),
    (N'15889', N'Hoằng Phú', N'Hoang Phu', N'Xã Hoằng Phú', N'Hoang Phu Commune', N'hoang_phu', N'40331', N'38', 4),
    (N'15910', N'Hoằng Sơn', N'Hoang Son', N'Xã Hoằng Sơn', N'Hoang Son Commune', N'hoang_son', N'40323', N'38', 4),
    (N'15925', N'Nguyệt Viên', N'Nguyet Vien', N'Phường Nguyệt Viên', N'Nguyet Vien Ward', N'nguyet_vien', N'40145', N'38', 3),
    (N'15961', N'Hoằng Lộc', N'Hoang Loc', N'Xã Hoằng Lộc', N'Hoang Loc Commune', N'hoang_loc', N'40340', N'38', 4),
    (N'15976', N'Hoằng Châu', N'Hoang Chau', N'Xã Hoằng Châu', N'Hoang Chau Commune', N'hoang_chau', N'40348', N'38', 4),
    (N'15991', N'Hoằng Tiến', N'Hoang Tien', N'Xã Hoằng Tiến', N'Hoang Tien Commune', N'hoang_tien', N'40312', N'38', 4),
    (N'16000', N'Hoằng Thanh', N'Hoang Thanh', N'Xã Hoằng Thanh', N'Hoang Thanh Commune', N'hoang_thanh', N'40311', N'38', 4),
    (N'16012', N'Hậu Lộc', N'Hau Loc', N'Xã Hậu Lộc', N'Hau Loc Commune', N'hau_loc', N'40406', N'38', 4),
    (N'16021', N'Triệu Lộc', N'Trieu Loc', N'Xã Triệu Lộc', N'Trieu Loc Commune', N'trieu_loc', N'40426', N'38', 4),
    (N'16033', N'Đông Thành', N'Dong Thanh', N'Xã Đông Thành', N'Dong Thanh Commune', N'dong_thanh', N'40433', N'38', 4),
    (N'16072', N'Hoa Lộc', N'Hoa Loc', N'Xã Hoa Lộc', N'Hoa Loc Commune', N'hoa_loc', N'40413', N'38', 4),
    (N'16078', N'Vạn Lộc', N'Van Loc', N'Xã Vạn Lộc', N'Van Loc Commune', N'van_loc', N'40434', N'38', 4),
    (N'16093', N'Nga Sơn', N'Nga Son', N'Xã Nga Sơn', N'Nga Son Commune', N'nga_son', N'40506', N'38', 4),
    (N'16108', N'Tân Tiến', N'Tan Tien', N'Xã Tân Tiến', N'Tan Tien Commune', N'tan_tien', N'40534', N'38', 4),
    (N'16114', N'Nga Thắng', N'Nga Thang', N'Xã Nga Thắng', N'Nga Thang Commune', N'nga_thang', N'40522', N'38', 4),
    (N'16138', N'Hồ Vương', N'Ho Vuong', N'Xã Hồ Vương', N'Ho Vuong Commune', N'ho_vuong', N'40533', N'38', 4),
    (N'16144', N'Nga An', N'Nga An', N'Xã Nga An', N'Nga An Commune', N'nga_an', N'40511', N'38', 4),
    (N'16171', N'Ba Đình', N'Ba Dinh', N'Xã Ba Đình', N'Ba Dinh Commune', N'ba_dinh', N'40519', N'38', 4),
    (N'16174', N'Như Xuân', N'Nhu Xuan', N'Xã Như Xuân', N'Nhu Xuan Commune', N'nhu_xuan', N'42524', N'38', 4),
    (N'16177', N'Xuân Bình', N'Xuan Binh', N'Xã Xuân Bình', N'Xuan Binh Commune', N'xuan_binh', N'42522', N'38', 4),
    (N'16186', N'Hoá Quỳ', N'Hoa Quy', N'Xã Hoá Quỳ', N'Hoa Quy Commune', N'hoa_quy', N'42511', N'38', 4),
    (N'16213', N'Thanh Phong', N'Thanh Phong', N'Xã Thanh Phong', N'Thanh Phong Commune', N'thanh_phong', N'42516', N'38', 4),
    (N'16222', N'Thanh Quân', N'Thanh Quan', N'Xã Thanh Quân', N'Thanh Quan Commune', N'thanh_quan', N'42515', N'38', 4),
    (N'16225', N'Thượng Ninh', N'Thuong Ninh', N'Xã Thượng Ninh', N'Thuong Ninh Commune', N'thuong_ninh', N'42509', N'38', 4),
    (N'16228', N'Như Thanh', N'Nhu Thanh', N'Xã Như Thanh', N'Nhu Thanh Commune', N'nhu_thanh', N'42423', N'38', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'16234', N'Xuân Du', N'Xuan Du', N'Xã Xuân Du', N'Xuan Du Commune', N'xuan_du', N'42410', N'38', 4),
    (N'16249', N'Mậu Lâm', N'Mau Lam', N'Xã Mậu Lâm', N'Mau Lam Commune', N'mau_lam', N'42408', N'38', 4),
    (N'16258', N'Xuân Thái', N'Xuan Thai', N'Xã Xuân Thái', N'Xuan Thai Commune', N'xuan_thai', N'42416', N'38', 4),
    (N'16264', N'Yên Thọ', N'Yen Tho', N'Xã Yên Thọ', N'Yen Tho Commune', N'yen_tho', N'42418', N'38', 4),
    (N'16273', N'Thanh Kỳ', N'Thanh Ky', N'Xã Thanh Kỳ', N'Thanh Ky Commune', N'thanh_ky', N'42422', N'38', 4),
    (N'16279', N'Nông Cống', N'Nong Cong', N'Xã Nông Cống', N'Nong Cong Commune', N'nong_cong', N'42306', N'38', 4),
    (N'16297', N'Trung Chính', N'Trung Chinh', N'Xã Trung Chính', N'Trung Chinh Commune', N'trung_chinh', N'42324', N'38', 4),
    (N'16309', N'Thắng Lợi', N'Thang Loi', N'Xã Thắng Lợi', N'Thang Loi Commune', N'thang_loi', N'42338', N'38', 4),
    (N'16342', N'Thăng Bình', N'Thang Binh', N'Xã Thăng Bình', N'Thang Binh Commune', N'thang_binh', N'42328', N'38', 4),
    (N'16348', N'Trường Văn', N'Truong Van', N'Xã Trường Văn', N'Truong Van Commune', N'truong_van', N'42339', N'38', 4),
    (N'16363', N'Tượng Lĩnh', N'Tuong Linh', N'Xã Tượng Lĩnh', N'Tuong Linh Commune', N'tuong_linh', N'42332', N'38', 4),
    (N'16369', N'Công Chính', N'Cong Chinh', N'Xã Công Chính', N'Cong Chinh Commune', N'cong_chinh', N'42335', N'38', 4),
    (N'16378', N'Đông Sơn', N'Dong Son', N'Phường Đông Sơn', N'Dong Son Ward', N'dong_son', N'40144', N'38', 3),
    (N'16417', N'Đông Quang', N'Dong Quang', N'Phường Đông Quang', N'Dong Quang Ward', N'dong_quang', N'40819', N'38', 3),
    (N'16438', N'Lưu Vệ', N'Luu Ve', N'Xã Lưu Vệ', N'Luu Ve Commune', N'luu_ve', N'42636', N'38', 4),
    (N'16480', N'Quảng Yên', N'Quang Yen', N'Xã Quảng Yên', N'Quang Yen Commune', N'quang_yen', N'42614', N'38', 4),
    (N'16489', N'Quảng Chính', N'Quang Chinh', N'Xã Quảng Chính', N'Quang Chinh Commune', N'quang_chinh', N'42633', N'38', 4),
    (N'16498', N'Quảng Ngọc', N'Quang Ngoc', N'Xã Quảng Ngọc', N'Quang Ngoc Commune', N'quang_ngoc', N'42623', N'38', 4),
    (N'16516', N'Nam Sầm Sơn', N'Nam Sam Son', N'Phường Nam Sầm Sơn', N'Nam Sam Son Ward', N'nam_sam_son', N'40218', N'38', 3),
    (N'16522', N'Quảng Phú', N'Quang Phu', N'Phường Quảng Phú', N'Quang Phu Ward', N'quang_phu', N'40140', N'38', 3),
    (N'16531', N'Sầm Sơn', N'Sam Son', N'Phường Sầm Sơn', N'Sam Son Ward', N'sam_son', N'40217', N'38', 3),
    (N'16540', N'Quảng Ninh', N'Quang Ninh', N'Xã Quảng Ninh', N'Quang Ninh Commune', N'quang_ninh', N'42617', N'38', 4),
    (N'16543', N'Quảng Bình', N'Quang Binh', N'Xã Quảng Bình', N'Quang Binh Commune', N'quang_binh', N'42621', N'38', 4),
    (N'16549', N'Tiên Trang', N'Tien Trang', N'Xã Tiên Trang', N'Tien Trang Commune', N'tien_trang', N'42627', N'38', 4),
    (N'16561', N'Tĩnh Gia', N'Tinh Gia', N'Phường Tĩnh Gia', N'Tinh Gia Ward', N'tinh_gia', N'42741', N'38', 3),
    (N'16576', N'Ngọc Sơn', N'Ngoc Son', N'Phường Ngọc Sơn', N'Ngoc Son Ward', N'ngoc_son', N'42740', N'38', 3),
    (N'16591', N'Các Sơn', N'Cac Son', N'Xã Các Sơn', N'Cac Son Commune', N'cac_son', N'42722', N'38', 4),
    (N'16594', N'Tân Dân', N'Tan Dan', N'Phường Tân Dân', N'Tan Dan Ward', N'tan_dan', N'42712', N'38', 3),
    (N'16597', N'Hải Lĩnh', N'Hai Linh', N'Phường Hải Lĩnh', N'Hai Linh Ward', N'hai_linh', N'42711', N'38', 3),
    (N'16609', N'Đào Duy Từ', N'Dao Duy Tu', N'Phường Đào Duy Từ', N'Dao Duy Tu Ward', N'dao_duy_tu', N'42742', N'38', 3),
    (N'16624', N'Trúc Lâm', N'Truc Lam', N'Phường Trúc Lâm', N'Truc Lam Ward', N'truc_lam', N'42730', N'38', 3),
    (N'16636', N'Trường Lâm', N'Truong Lam', N'Xã Trường Lâm', N'Truong Lam Commune', N'truong_lam', N'42736', N'38', 4),
    (N'16645', N'Hải Bình', N'Hai Binh', N'Phường Hải Bình', N'Hai Binh Ward', N'hai_binh', N'42727', N'38', 3),
    (N'16654', N'Nghi Sơn', N'Nghi Son', N'Phường Nghi Sơn', N'Nghi Son Ward', N'nghi_son', N'42739', N'38', 3),
    (N'16681', N'Thành Vinh', N'Thanh Vinh', N'Phường Thành Vinh', N'Thanh Vinh Ward', N'thanh_vinh', N'43132', N'40', 3),
    (N'16690', N'Trường Vinh', N'Truong Vinh', N'Phường Trường Vinh', N'Truong Vinh Ward', N'truong_vinh', N'43131', N'40', 3),
    (N'16702', N'Vinh Phú', N'Vinh Phu', N'Phường Vinh Phú', N'Vinh Phu Ward', N'vinh_phu', N'43134', N'40', 3),
    (N'16708', N'Vinh Lộc', N'Vinh Loc', N'Phường Vinh Lộc', N'Vinh Loc Ward', N'vinh_loc', N'43135', N'40', 3),
    (N'16732', N'Cửa Lò', N'Cua Lo', N'Phường Cửa Lò', N'Cua Lo Ward', N'cua_lo', N'43136', N'40', 3),
    (N'16738', N'Quế Phong', N'Que Phong', N'Xã Quế Phong', N'Que Phong Commune', N'que_phong', N'44070', N'40', 4),
    (N'16744', N'Thông Thụ', N'Thong Thu', N'Xã Thông Thụ', N'Thong Thu Commune', N'thong_thu', N'44066', N'40', 4),
    (N'16750', N'Tiền Phong', N'Tien Phong', N'Xã Tiền Phong', N'Tien Phong Commune', N'tien_phong', N'44064', N'40', 4),
    (N'16756', N'Tri Lễ', N'Tri Le', N'Xã Tri Lễ', N'Tri Le Commune', N'tri_le', N'44069', N'40', 4),
    (N'16774', N'Mường Quàng', N'Muong Quang', N'Xã Mường Quàng', N'Muong Quang Commune', N'muong_quang', N'44071', N'40', 4),
    (N'16777', N'Quỳ Châu', N'Quy Chau', N'Xã Quỳ Châu', N'Quy Chau Commune', N'quy_chau', N'44018', N'40', 4),
    (N'16792', N'Châu Tiến', N'Chau Tien', N'Xã Châu Tiến', N'Chau Tien Commune', N'chau_tien', N'44013', N'40', 4),
    (N'16801', N'Hùng Chân', N'Hung Chan', N'Xã Hùng Chân', N'Hung Chan Commune', N'hung_chan', N'44019', N'40', 4),
    (N'16804', N'Châu Bình', N'Chau Binh', N'Xã Châu Bình', N'Chau Binh Commune', N'chau_binh', N'44007', N'40', 4),
    (N'16813', N'Mường Xén', N'Muong Xen', N'Xã Mường Xén', N'Muong Xen Commune', N'muong_xen', N'44406', N'40', 4),
    (N'16816', N'Mỹ Lý', N'My Ly', N'Xã Mỹ Lý', N'My Ly Commune', N'my_ly', N'44419', N'40', 4),
    (N'16819', N'Bắc Lý', N'Bac Ly', N'Xã Bắc Lý', N'Bac Ly Commune', N'bac_ly', N'44418', N'40', 4),
    (N'16822', N'Keng Đu', N'Keng Du', N'Xã Keng Đu', N'Keng Du Commune', N'keng_du', N'44417', N'40', 4),
    (N'16828', N'Huồi Tụ', N'Huoi Tu', N'Xã Huồi Tụ', N'Huoi Tu Commune', N'huoi_tu', N'44414', N'40', 4),
    (N'16831', N'Mường Lống', N'Muong Long', N'Xã Mường Lống', N'Muong Long Commune', N'muong_long', N'44411', N'40', 4),
    (N'16834', N'Na Loi', N'Na Loi', N'Xã Na Loi', N'Na Loi Commune', N'na_loi', N'44415', N'40', 4),
    (N'16837', N'Nậm Cắn', N'Nam Can', N'Xã Nậm Cắn', N'Nam Can Commune', N'nam_can', N'44413', N'40', 4),
    (N'16849', N'Hữu Kiệm', N'Huu Kiem', N'Xã Hữu Kiệm', N'Huu Kiem Commune', N'huu_kiem', N'44420', N'40', 4),
    (N'16855', N'Chiêu Lưu', N'Chieu Luu', N'Xã Chiêu Lưu', N'Chieu Luu Commune', N'chieu_luu', N'44407', N'40', 4),
    (N'16858', N'Mường Típ', N'Muong Tip', N'Xã Mường Típ', N'Muong Tip Commune', N'muong_tip', N'44423', N'40', 4),
    (N'16870', N'Na Ngoi', N'Na Ngoi', N'Xã Na Ngoi', N'Na Ngoi Commune', N'na_ngoi', N'44425', N'40', 4),
    (N'16876', N'Tương Dương', N'Tuong Duong', N'Xã Tương Dương', N'Tuong Duong Commune', N'tuong_duong', N'44374', N'40', 4),
    (N'16882', N'Nhôn Mai', N'Nhon Mai', N'Xã Nhôn Mai', N'Nhon Mai Commune', N'nhon_mai', N'44367', N'40', 4),
    (N'16885', N'Hữu Khuông', N'Huu Khuong', N'Xã Hữu Khuông', N'Huu Khuong Commune', N'huu_khuong', N'44365', N'40', 4),
    (N'16903', N'Nga My', N'Nga My', N'Xã Nga My', N'Nga My Commune', N'nga_my', N'44362', N'40', 4),
    (N'16906', N'Lượng Minh', N'Luong Minh', N'Xã Lượng Minh', N'Luong Minh Commune', N'luong_minh', N'44364', N'40', 4),
    (N'16909', N'Yên Hoà', N'Yen Hoa', N'Xã Yên Hoà', N'Yen Hoa Commune', N'yen_hoa', N'44360', N'40', 4),
    (N'16912', N'Yên Na', N'Yen Na', N'Xã Yên Na', N'Yen Na Commune', N'yen_na', N'44359', N'40', 4),
    (N'16933', N'Tam Quang', N'Tam Quang', N'Xã Tam Quang', N'Tam Quang Commune', N'tam_quang', N'44370', N'40', 4),
    (N'16936', N'Tam Thái', N'Tam Thai', N'Xã Tam Thái', N'Tam Thai Commune', N'tam_thai', N'44369', N'40', 4),
    (N'16939', N'Thái Hoà', N'Thai Hoa', N'Phường Thái Hoà', N'Thai Hoa Ward', N'thai_hoa', N'44816', N'40', 3),
    (N'16941', N'Nghĩa Đàn', N'Nghia Dan', N'Xã Nghĩa Đàn', N'Nghia Dan Commune', N'nghia_dan', N'43706', N'40', 4),
    (N'16951', N'Nghĩa Lâm', N'Nghia Lam', N'Xã Nghĩa Lâm', N'Nghia Lam Commune', N'nghia_lam', N'43713', N'40', 4),
    (N'16969', N'Nghĩa Thọ', N'Nghia Tho', N'Xã Nghĩa Thọ', N'Nghia Tho Commune', N'nghia_tho', N'43708', N'40', 4),
    (N'16972', N'Nghĩa Hưng', N'Nghia Hung', N'Xã Nghĩa Hưng', N'Nghia Hung Commune', N'nghia_hung', N'43721', N'40', 4),
    (N'16975', N'Nghĩa Mai', N'Nghia Mai', N'Xã Nghĩa Mai', N'Nghia Mai Commune', N'nghia_mai', N'43718', N'40', 4),
    (N'17011', N'Tây Hiếu', N'Tay Hieu', N'Phường Tây Hiếu', N'Tay Hieu Ward', N'tay_hieu', N'44813', N'40', 3),
    (N'17017', N'Đông Hiếu', N'Dong Hieu', N'Xã Đông Hiếu', N'Dong Hieu Commune', N'dong_hieu', N'44815', N'40', 4),
    (N'17029', N'Nghĩa Lộc', N'Nghia Loc', N'Xã Nghĩa Lộc', N'Nghia Loc Commune', N'nghia_loc', N'43730', N'40', 4),
    (N'17032', N'Nghĩa Khánh', N'Nghia Khanh', N'Xã Nghĩa Khánh', N'Nghia Khanh Commune', N'nghia_khanh', N'43728', N'40', 4),
    (N'17035', N'Quỳ Hợp', N'Quy Hop', N'Xã Quỳ Hợp', N'Quy Hop Commune', N'quy_hop', N'43906', N'40', 4),
    (N'17044', N'Châu Hồng', N'Chau Hong', N'Xã Châu Hồng', N'Chau Hong Commune', N'chau_hong', N'43917', N'40', 4),
    (N'17056', N'Châu Lộc', N'Chau Loc', N'Xã Châu Lộc', N'Chau Loc Commune', N'chau_loc', N'43911', N'40', 4),
    (N'17059', N'Tam Hợp', N'Tam Hop', N'Xã Tam Hợp', N'Tam Hop Commune', N'tam_hop', N'43912', N'40', 4),
    (N'17071', N'Minh Hợp', N'Minh Hop', N'Xã Minh Hợp', N'Minh Hop Commune', N'minh_hop', N'43907', N'40', 4),
    (N'17077', N'Mường Ham', N'Muong Ham', N'Xã Mường Ham', N'Muong Ham Commune', N'muong_ham', N'43927', N'40', 4),
    (N'17089', N'Mường Chọng', N'Muong Chong', N'Xã Mường Chọng', N'Muong Chong Commune', N'muong_chong', N'43928', N'40', 4),
    (N'17110', N'Hoàng Mai', N'Hoang Mai', N'Phường Hoàng Mai', N'Hoang Mai Ward', N'hoang_mai', N'44916', N'40', 3),
    (N'17125', N'Quỳnh Mai', N'Quynh Mai', N'Phường Quỳnh Mai', N'Quynh Mai Ward', N'quynh_mai', N'44918', N'40', 3),
    (N'17128', N'Tân Mai', N'Tan Mai', N'Phường Tân Mai', N'Tan Mai Ward', N'tan_mai', N'44917', N'40', 3),
    (N'17143', N'Quỳnh Văn', N'Quynh Van', N'Xã Quỳnh Văn', N'Quynh Van Commune', N'quynh_van', N'43531', N'40', 4),
    (N'17149', N'Quỳnh Tam', N'Quynh Tam', N'Xã Quỳnh Tam', N'Quynh Tam Commune', N'quynh_tam', N'43536', N'40', 4),
    (N'17170', N'Quỳnh Sơn', N'Quynh Son', N'Xã Quỳnh Sơn', N'Quynh Son Commune', N'quynh_son', N'43529', N'40', 4),
    (N'17176', N'Quỳnh Anh', N'Quynh Anh', N'Xã Quỳnh Anh', N'Quynh Anh Commune', N'quynh_anh', N'43540', N'40', 4),
    (N'17179', N'Quỳnh Lưu', N'Quynh Luu', N'Xã Quỳnh Lưu', N'Quynh Luu Commune', N'quynh_luu', N'43539', N'40', 4),
    (N'17212', N'Quỳnh Phú', N'Quynh Phu', N'Xã Quỳnh Phú', N'Quynh Phu Commune', N'quynh_phu', N'43541', N'40', 4),
    (N'17224', N'Quỳnh Thắng', N'Quynh Thang', N'Xã Quỳnh Thắng', N'Quynh Thang Commune', N'quynh_thang', N'43534', N'40', 4),
    (N'17230', N'Bình Chuẩn', N'Binh Chuan', N'Xã Bình Chuẩn', N'Binh Chuan Commune', N'binh_chuan', N'44318', N'40', 4),
    (N'17239', N'Mậu Thạch', N'Mau Thach', N'Xã Mậu Thạch', N'Mau Thach Commune', N'mau_thach', N'44320', N'40', 4),
    (N'17242', N'Cam Phục', N'Cam Phuc', N'Xã Cam Phục', N'Cam Phuc Commune', N'cam_phuc', N'44321', N'40', 4),
    (N'17248', N'Châu Khê', N'Chau Khe', N'Xã Châu Khê', N'Chau Khe Commune', N'chau_khe', N'44310', N'40', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'17254', N'Con Cuông', N'Con Cuong', N'Xã Con Cuông', N'Con Cuong Commune', N'con_cuong', N'44319', N'40', 4),
    (N'17263', N'Môn Sơn', N'Mon Son', N'Xã Môn Sơn', N'Mon Son Commune', N'mon_son', N'44312', N'40', 4),
    (N'17266', N'Tân Kỳ', N'Tan Ky', N'Xã Tân Kỳ', N'Tan Ky Commune', N'tan_ky', N'43806', N'40', 4),
    (N'17272', N'Tân Phú', N'Tan Phu', N'Xã Tân Phú', N'Tan Phu Commune', N'tan_phu', N'43811', N'40', 4),
    (N'17278', N'Giai Xuân', N'Giai Xuan', N'Xã Giai Xuân', N'Giai Xuan Commune', N'giai_xuan', N'43817', N'40', 4),
    (N'17284', N'Nghĩa Đồng', N'Nghia Dong', N'Xã Nghĩa Đồng', N'Nghia Dong Commune', N'nghia_dong', N'43815', N'40', 4),
    (N'17287', N'Tiên Đồng', N'Tien Dong', N'Xã Tiên Đồng', N'Tien Dong Commune', N'tien_dong', N'43828', N'40', 4),
    (N'17305', N'Tân An', N'Tan An', N'Xã Tân An', N'Tan An Commune', N'tan_an', N'43821', N'40', 4),
    (N'17326', N'Nghĩa Hành', N'Nghia Hanh', N'Xã Nghĩa Hành', N'Nghia Hanh Commune', N'nghia_hanh', N'43825', N'40', 4),
    (N'17329', N'Anh Sơn', N'Anh Son', N'Xã Anh Sơn', N'Anh Son Commune', N'anh_son', N'44227', N'40', 4),
    (N'17335', N'Thành Bình Thọ', N'Thanh Binh Tho', N'Xã Thành Bình Thọ', N'Thanh Binh Tho Commune', N'thanh_binh_tho', N'44232', N'40', 4),
    (N'17344', N'Nhân Hoà', N'Nhan Hoa', N'Xã Nhân Hoà', N'Nhan Hoa Commune', N'nhan_hoa', N'44229', N'40', 4),
    (N'17357', N'Vĩnh Tường', N'Vinh Tuong', N'Xã Vĩnh Tường', N'Vinh Tuong Commune', N'vinh_tuong', N'44231', N'40', 4),
    (N'17365', N'Anh Sơn Đông', N'Anh Son Dong', N'Xã Anh Sơn Đông', N'Anh Son Dong Commune', N'anh_son_dong', N'44230', N'40', 4),
    (N'17380', N'Yên Xuân', N'Yen Xuan', N'Xã Yên Xuân', N'Yen Xuan Commune', N'yen_xuan', N'44228', N'40', 4),
    (N'17395', N'Hùng Châu', N'Hung Chau', N'Xã Hùng Châu', N'Hung Chau Commune', N'hung_chau', N'43476', N'40', 4),
    (N'17416', N'Đức Châu', N'Duc Chau', N'Xã Đức Châu', N'Duc Chau Commune', N'duc_chau', N'43446', N'40', 4),
    (N'17419', N'Hải Châu', N'Hai Chau', N'Xã Hải Châu', N'Hai Chau Commune', N'hai_chau', N'43448', N'40', 4),
    (N'17443', N'Quảng Châu', N'Quang Chau', N'Xã Quảng Châu', N'Quang Chau Commune', N'quang_chau', N'43447', N'40', 4),
    (N'17464', N'Diễn Châu', N'Dien Chau', N'Xã Diễn Châu', N'Dien Chau Commune', N'dien_chau', N'43445', N'40', 4),
    (N'17476', N'Minh Châu', N'Minh Chau', N'Xã Minh Châu', N'Minh Chau Commune', N'minh_chau', N'43411', N'40', 4),
    (N'17479', N'An Châu', N'An Chau', N'Xã An Châu', N'An Chau Commune', N'an_chau', N'43475', N'40', 4),
    (N'17488', N'Tân Châu', N'Tan Chau', N'Xã Tân Châu', N'Tan Chau Commune', N'tan_chau', N'43449', N'40', 4),
    (N'17506', N'Yên Thành', N'Yen Thanh', N'Xã Yên Thành', N'Yen Thanh Commune', N'yen_thanh', N'43645', N'40', 4),
    (N'17515', N'Bình Minh', N'Binh Minh', N'Xã Bình Minh', N'Binh Minh Commune', N'binh_minh', N'43676', N'40', 4),
    (N'17521', N'Quang Đồng', N'Quang Dong', N'Xã Quang Đồng', N'Quang Dong Commune', N'quang_dong', N'43649', N'40', 4),
    (N'17524', N'Giai Lạc', N'Giai Lac', N'Xã Giai Lạc', N'Giai Lac Commune', N'giai_lac', N'43675', N'40', 4),
    (N'17530', N'Đông Thành', N'Dong Thanh', N'Xã Đông Thành', N'Dong Thanh Commune', N'dong_thanh', N'43677', N'40', 4),
    (N'17560', N'Vân Du', N'Van Du', N'Xã Vân Du', N'Van Du Commune', N'van_du', N'43648', N'40', 4),
    (N'17569', N'Quan Thành', N'Quan Thanh', N'Xã Quan Thành', N'Quan Thanh Commune', N'quan_thanh', N'43646', N'40', 4),
    (N'17605', N'Hợp Minh', N'Hop Minh', N'Xã Hợp Minh', N'Hop Minh Commune', N'hop_minh', N'43647', N'40', 4),
    (N'17611', N'Vân Tụ', N'Van Tu', N'Xã Vân Tụ', N'Van Tu Commune', N'van_tu', N'43620', N'40', 4),
    (N'17623', N'Bạch Ngọc', N'Bach Ngoc', N'Xã Bạch Ngọc', N'Bach Ngoc Commune', N'bach_ngoc', N'44129', N'40', 4),
    (N'17641', N'Lương Sơn', N'Luong Son', N'Xã Lương Sơn', N'Luong Son Commune', N'luong_son', N'44142', N'40', 4),
    (N'17662', N'Đô Lương', N'Do Luong', N'Xã Đô Lương', N'Do Luong Commune', N'do_luong', N'44106', N'40', 4),
    (N'17677', N'Văn Hiến', N'Van Hien', N'Xã Văn Hiến', N'Van Hien Commune', N'van_hien', N'44139', N'40', 4),
    (N'17689', N'Thuần Trung', N'Thuan Trung', N'Xã Thuần Trung', N'Thuan Trung Commune', N'thuan_trung', N'44141', N'40', 4),
    (N'17707', N'Bạch Hà', N'Bach Ha', N'Xã Bạch Hà', N'Bach Ha Commune', N'bach_ha', N'44140', N'40', 4),
    (N'17713', N'Đại Đồng', N'Dai Dong', N'Xã Đại Đồng', N'Dai Dong Commune', N'dai_dong', N'44710', N'40', 4),
    (N'17722', N'Hạnh Lâm', N'Hanh Lam', N'Xã Hạnh Lâm', N'Hanh Lam Commune', N'hanh_lam', N'44720', N'40', 4),
    (N'17728', N'Cát Ngạn', N'Cat Ngan', N'Xã Cát Ngạn', N'Cat Ngan Commune', N'cat_ngan', N'44747', N'40', 4),
    (N'17743', N'Tam Đồng', N'Tam Dong', N'Xã Tam Đồng', N'Tam Dong Commune', N'tam_dong', N'44746', N'40', 4),
    (N'17759', N'Sơn Lâm', N'Son Lam', N'Xã Sơn Lâm', N'Son Lam Commune', N'son_lam', N'44748', N'40', 4),
    (N'17770', N'Hoa Quân', N'Hoa Quan', N'Xã Hoa Quân', N'Hoa Quan Commune', N'hoa_quan', N'44749', N'40', 4),
    (N'17779', N'Xuân Lâm', N'Xuan Lam', N'Xã Xuân Lâm', N'Xuan Lam Commune', N'xuan_lam', N'44776', N'40', 4),
    (N'17791', N'Kim Bảng', N'Kim Bang', N'Xã Kim Bảng', N'Kim Bang Commune', N'kim_bang', N'44733', N'40', 4),
    (N'17818', N'Bích Hào', N'Bich Hao', N'Xã Bích Hào', N'Bich Hao Commune', N'bich_hao', N'44775', N'40', 4),
    (N'17827', N'Nghi Lộc', N'Nghi Loc', N'Xã Nghi Lộc', N'Nghi Loc Commune', N'nghi_loc', N'43336', N'40', 4),
    (N'17833', N'Hải Lộc', N'Hai Loc', N'Xã Hải Lộc', N'Hai Loc Commune', N'hai_loc', N'43341', N'40', 4),
    (N'17842', N'Thần Lĩnh', N'Than Linh', N'Xã Thần Lĩnh', N'Than Linh Commune', N'than_linh', N'43340', N'40', 4),
    (N'17854', N'Văn Kiều', N'Van Kieu', N'Xã Văn Kiều', N'Van Kieu Commune', N'van_kieu', N'43342', N'40', 4),
    (N'17857', N'Phúc Lộc', N'Phuc Loc', N'Xã Phúc Lộc', N'Phuc Loc Commune', N'phuc_loc', N'43337', N'40', 4),
    (N'17866', N'Trung Lộc', N'Trung Loc', N'Xã Trung Lộc', N'Trung Loc Commune', N'trung_loc', N'43339', N'40', 4),
    (N'17878', N'Đông Lộc', N'Dong Loc', N'Xã Đông Lộc', N'Dong Loc Commune', N'dong_loc', N'43338', N'40', 4),
    (N'17920', N'Vinh Hưng', N'Vinh Hung', N'Phường Vinh Hưng', N'Vinh Hung Ward', N'vinh_hung', N'43133', N'40', 3),
    (N'17935', N'Nam Đàn', N'Nam Dan', N'Xã Nam Đàn', N'Nam Dan Commune', N'nam_dan', N'44631', N'40', 4),
    (N'17944', N'Đại Huệ', N'Dai Hue', N'Xã Đại Huệ', N'Dai Hue Commune', N'dai_hue', N'44632', N'40', 4),
    (N'17950', N'Vạn An', N'Van An', N'Xã Vạn An', N'Van An Commune', N'van_an', N'44630', N'40', 4),
    (N'17971', N'Kim Liên', N'Kim Lien', N'Xã Kim Liên', N'Kim Lien Commune', N'kim_lien', N'44617', N'40', 4),
    (N'17989', N'Thiên Nhẫn', N'Thien Nhan', N'Xã Thiên Nhẫn', N'Thien Nhan Commune', N'thien_nhan', N'44633', N'40', 4),
    (N'18001', N'Hưng Nguyên', N'Hung Nguyen', N'Xã Hưng Nguyên', N'Hung Nguyen Commune', N'hung_nguyen', N'44506', N'40', 4),
    (N'18007', N'Yên Trung', N'Yen Trung', N'Xã Yên Trung', N'Yen Trung Commune', N'yen_trung', N'44529', N'40', 4),
    (N'18028', N'Hưng Nguyên Nam', N'Hung Nguyen Nam', N'Xã Hưng Nguyên Nam', N'Hung Nguyen Nam Commune', N'hung_nguyen_nam', N'44530', N'40', 4),
    (N'18040', N'Lam Thành', N'Lam Thanh', N'Xã Lam Thành', N'Lam Thanh Commune', N'lam_thanh', N'44531', N'40', 4),
    (N'18073', N'Thành Sen', N'Thanh Sen', N'Phường Thành Sen', N'Thanh Sen Ward', N'thanh_sen', N'45122', N'42', 3),
    (N'18100', N'Trần Phú', N'Tran Phu', N'Phường Trần Phú', N'Tran Phu Ward', N'tran_phu', N'45123', N'42', 3),
    (N'18115', N'Bắc Hồng Lĩnh', N'Bac Hong Linh', N'Phường Bắc Hồng Lĩnh', N'Bac Hong Linh Ward', N'bac_hong_linh', N'45612', N'42', 3),
    (N'18118', N'Nam Hồng Lĩnh', N'Nam Hong Linh', N'Phường Nam Hồng Lĩnh', N'Nam Hong Linh Ward', N'nam_hong_linh', N'45613', N'42', 3),
    (N'18133', N'Hương Sơn', N'Huong Son', N'Xã Hương Sơn', N'Huong Son Commune', N'huong_son', N'45838', N'42', 4),
    (N'18160', N'Sơn Hồng', N'Son Hong', N'Xã Sơn Hồng', N'Son Hong Commune', N'son_hong', N'45835', N'42', 4),
    (N'18163', N'Sơn Tiến', N'Son Tien', N'Xã Sơn Tiến', N'Son Tien Commune', N'son_tien', N'45820', N'42', 4),
    (N'18172', N'Sơn Tây', N'Son Tay', N'Xã Sơn Tây', N'Son Tay Commune', N'son_tay', N'45833', N'42', 4),
    (N'18184', N'Sơn Giang', N'Son Giang', N'Xã Sơn Giang', N'Son Giang Commune', N'son_giang', N'45822', N'42', 4),
    (N'18196', N'Sơn Kim 1', N'Son Kim 1', N'Xã Sơn Kim 1', N'Commune Son Kim 1', N'son_kim_1', N'45836', N'42', 4),
    (N'18199', N'Sơn Kim 2', N'Son Kim 2', N'Xã Sơn Kim 2', N'Commune Son Kim 2', N'son_kim_2', N'45837', N'42', 4),
    (N'18202', N'Tứ Mỹ', N'Tu My', N'Xã Tứ Mỹ', N'Tu My Commune', N'tu_my', N'45839', N'42', 4),
    (N'18223', N'Kim Hoa', N'Kim Hoa', N'Xã Kim Hoa', N'Kim Hoa Commune', N'kim_hoa', N'45829', N'42', 4),
    (N'18229', N'Đức Thọ', N'Duc Tho', N'Xã Đức Thọ', N'Duc Tho Commune', N'duc_tho', N'45706', N'42', 4),
    (N'18244', N'Đức Minh', N'Duc Minh', N'Xã Đức Minh', N'Duc Minh Commune', N'duc_minh', N'45736', N'42', 4),
    (N'18262', N'Đức Quang', N'Duc Quang', N'Xã Đức Quang', N'Duc Quang Commune', N'duc_quang', N'45734', N'42', 4),
    (N'18277', N'Đức Thịnh', N'Duc Thinh', N'Xã Đức Thịnh', N'Duc Thinh Commune', N'duc_thinh', N'45735', N'42', 4),
    (N'18304', N'Đức Đồng', N'Duc Dong', N'Xã Đức Đồng', N'Duc Dong Commune', N'duc_dong', N'45731', N'42', 4),
    (N'18313', N'Vũ Quang', N'Vu Quang', N'Xã Vũ Quang', N'Vu Quang Commune', N'vu_quang', N'45906', N'42', 4),
    (N'18322', N'Mai Hoa', N'Mai Hoa', N'Xã Mai Hoa', N'Mai Hoa Commune', N'mai_hoa', N'45918', N'42', 4),
    (N'18328', N'Thượng Đức', N'Thuong Duc', N'Xã Thượng Đức', N'Thuong Duc Commune', N'thuong_duc', N'45919', N'42', 4),
    (N'18352', N'Nghi Xuân', N'Nghi Xuan', N'Xã Nghi Xuân', N'Nghi Xuan Commune', N'nghi_xuan', N'45525', N'42', 4),
    (N'18364', N'Đan Hải', N'Dan Hai', N'Xã Đan Hải', N'Dan Hai Commune', N'dan_hai', N'45526', N'42', 4),
    (N'18373', N'Tiên Điền', N'Tien Dien', N'Xã Tiên Điền', N'Tien Dien Commune', N'tien_dien', N'45506', N'42', 4),
    (N'18394', N'Cổ Đạm', N'Co Dam', N'Xã Cổ Đạm', N'Co Dam Commune', N'co_dam', N'45519', N'42', 4),
    (N'18406', N'Can Lộc', N'Can Loc', N'Xã Can Lộc', N'Can Loc Commune', N'can_loc', N'45329', N'42', 4),
    (N'18409', N'Hồng Lộc', N'Hong Loc', N'Xã Hồng Lộc', N'Hong Loc Commune', N'hong_loc', N'45410', N'42', 4),
    (N'18418', N'Tùng Lộc', N'Tung Loc', N'Xã Tùng Lộc', N'Tung Loc Commune', N'tung_loc', N'45310', N'42', 4),
    (N'18436', N'Trường Lưu', N'Truong Luu', N'Xã Trường Lưu', N'Truong Luu Commune', N'truong_luu', N'45330', N'42', 4),
    (N'18466', N'Gia Hanh', N'Gia Hanh', N'Xã Gia Hanh', N'Gia Hanh Commune', N'gia_hanh', N'45321', N'42', 4),
    (N'18481', N'Xuân Lộc', N'Xuan Loc', N'Xã Xuân Lộc', N'Xuan Loc Commune', N'xuan_loc', N'45324', N'42', 4),
    (N'18484', N'Đồng Lộc', N'Dong Loc', N'Xã Đồng Lộc', N'Dong Loc Commune', N'dong_loc', N'45325', N'42', 4),
    (N'18496', N'Hương Khê', N'Huong Khe', N'Xã Hương Khê', N'Huong Khe Commune', N'huong_khe', N'46006', N'42', 4),
    (N'18502', N'Hà Linh', N'Ha Linh', N'Xã Hà Linh', N'Ha Linh Commune', N'ha_linh', N'46011', N'42', 4),
    (N'18523', N'Hương Bình', N'Huong Binh', N'Xã Hương Bình', N'Huong Binh Commune', N'huong_binh', N'46016', N'42', 4),
    (N'18532', N'Hương Phố', N'Huong Pho', N'Xã Hương Phố', N'Huong Pho Commune', N'huong_pho', N'46028', N'42', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'18544', N'Hương Xuân', N'Huong Xuan', N'Xã Hương Xuân', N'Huong Xuan Commune', N'huong_xuan', N'46022', N'42', 4),
    (N'18547', N'Phúc Trạch', N'Phuc Trach', N'Xã Phúc Trạch', N'Phuc Trach Commune', N'phuc_trach', N'46026', N'42', 4),
    (N'18550', N'Hương Đô', N'Huong Do', N'Xã Hương Đô', N'Huong Do Commune', N'huong_do', N'46007', N'42', 4),
    (N'18562', N'Thạch Hà', N'Thach Ha', N'Xã Thạch Hà', N'Thach Ha Commune', N'thach_ha', N'45206', N'42', 4),
    (N'18568', N'Lộc Hà', N'Loc Ha', N'Xã Lộc Hà', N'Loc Ha Commune', N'loc_ha', N'45413', N'42', 4),
    (N'18583', N'Mai Phụ', N'Mai Phu', N'Xã Mai Phụ', N'Mai Phu Commune', N'mai_phu', N'45417', N'42', 4),
    (N'18586', N'Đông Kinh', N'Dong Kinh', N'Xã Đông Kinh', N'Dong Kinh Commune', N'dong_kinh', N'45239', N'42', 4),
    (N'18601', N'Việt Xuyên', N'Viet Xuyen', N'Xã Việt Xuyên', N'Viet Xuyen Commune', N'viet_xuyen', N'45238', N'42', 4),
    (N'18604', N'Thạch Khê', N'Thach Khe', N'Xã Thạch Khê', N'Thach Khe Commune', N'thach_khe', N'45211', N'42', 4),
    (N'18619', N'Đồng Tiến', N'Dong Tien', N'Xã Đồng Tiến', N'Dong Tien Commune', N'dong_tien', N'45125', N'42', 4),
    (N'18628', N'Thạch Lạc', N'Thach Lac', N'Xã Thạch Lạc', N'Thach Lac Commune', N'thach_lac', N'45213', N'42', 4),
    (N'18634', N'Toàn Lưu', N'Toan Luu', N'Xã Toàn Lưu', N'Toan Luu Commune', N'toan_luu', N'45237', N'42', 4),
    (N'18652', N'Hà Huy Tập', N'Ha Huy Tap', N'Phường Hà Huy Tập', N'Ha Huy Tap Ward', N'ha_huy_tap', N'45124', N'42', 3),
    (N'18667', N'Thạch Xuân', N'Thach Xuan', N'Xã Thạch Xuân', N'Thach Xuan Commune', N'thach_xuan', N'45234', N'42', 4),
    (N'18673', N'Cẩm Xuyên', N'Cam Xuyen', N'Xã Cẩm Xuyên', N'Cam Xuyen Commune', N'cam_xuyen', N'46106', N'42', 4),
    (N'18676', N'Thiên Cầm', N'Thien Cam', N'Xã Thiên Cầm', N'Thien Cam Commune', N'thien_cam', N'46109', N'42', 4),
    (N'18682', N'Yên Hoà', N'Yen Hoa', N'Xã Yên Hoà', N'Yen Hoa Commune', N'yen_hoa', N'46112', N'42', 4),
    (N'18685', N'Cẩm Bình', N'Cam Binh', N'Xã Cẩm Bình', N'Cam Binh Commune', N'cam_binh', N'46117', N'42', 4),
    (N'18736', N'Cẩm Hưng', N'Cam Hung', N'Xã Cẩm Hưng', N'Cam Hung Commune', N'cam_hung', N'46124', N'42', 4),
    (N'18739', N'Cẩm Duệ', N'Cam Due', N'Xã Cẩm Duệ', N'Cam Due Commune', N'cam_due', N'46120', N'42', 4),
    (N'18742', N'Cẩm Trung', N'Cam Trung', N'Xã Cẩm Trung', N'Cam Trung Commune', N'cam_trung', N'46131', N'42', 4),
    (N'18748', N'Cẩm Lạc', N'Cam Lac', N'Xã Cẩm Lạc', N'Cam Lac Commune', N'cam_lac', N'46127', N'42', 4),
    (N'18754', N'Sông Trí', N'Song Tri', N'Phường Sông Trí', N'Song Tri Ward', N'song_tri', N'46218', N'42', 3),
    (N'18766', N'Kỳ Xuân', N'Ky Xuan', N'Xã Kỳ Xuân', N'Ky Xuan Commune', N'ky_xuan', N'46308', N'42', 4),
    (N'18775', N'Kỳ Anh', N'Ky Anh', N'Xã Kỳ Anh', N'Ky Anh Commune', N'ky_anh', N'46327', N'42', 4),
    (N'18781', N'Hải Ninh', N'Hai Ninh', N'Phường Hải Ninh', N'Hai Ninh Ward', N'hai_ninh', N'46219', N'42', 3),
    (N'18787', N'Kỳ Văn', N'Ky Van', N'Xã Kỳ Văn', N'Ky Van Commune', N'ky_van', N'46315', N'42', 4),
    (N'18790', N'Kỳ Khang', N'Ky Khang', N'Xã Kỳ Khang', N'Ky Khang Commune', N'ky_khang', N'46313', N'42', 4),
    (N'18814', N'Kỳ Hoa', N'Ky Hoa', N'Xã Kỳ Hoa', N'Ky Hoa Commune', N'ky_hoa', N'46217', N'42', 4),
    (N'18823', N'Vũng Áng', N'Vung Ang', N'Phường Vũng Áng', N'Vung Ang Ward', N'vung_ang', N'46221', N'42', 3),
    (N'18832', N'Hoành Sơn', N'Hoanh Son', N'Phường Hoành Sơn', N'Hoanh Son Ward', N'hoanh_son', N'46220', N'42', 3),
    (N'18838', N'Kỳ Lạc', N'Ky Lac', N'Xã Kỳ Lạc', N'Ky Lac Commune', N'ky_lac', N'46326', N'42', 4),
    (N'18844', N'Kỳ Thượng', N'Ky Thuong', N'Xã Kỳ Thượng', N'Ky Thuong Commune', N'ky_thuong', N'46323', N'42', 4),
    (N'18859', N'Đồng Thuận', N'Dong Thuan', N'Phường Đồng Thuận', N'Dong Thuan Ward', N'dong_thuan', N'47123', N'44', 3),
    (N'18871', N'Đồng Sơn', N'Dong Son', N'Phường Đồng Sơn', N'Dong Son Ward', N'dong_son', N'47110', N'44', 3),
    (N'18880', N'Đồng Hới', N'Dong Hoi', N'Phường Đồng Hới', N'Dong Hoi Ward', N'dong_hoi', N'47122', N'44', 3),
    (N'18901', N'Minh Hoá', N'Minh Hoa', N'Xã Minh Hoá', N'Minh Hoa Commune', N'minh_hoa', N'47622', N'44', 4),
    (N'18904', N'Dân Hoá', N'Dan Hoa', N'Xã Dân Hoá', N'Dan Hoa Commune', N'dan_hoa', N'47613', N'44', 4),
    (N'18919', N'Tân Thành', N'Tan Thanh', N'Xã Tân Thành', N'Tan Thanh Commune', N'tan_thanh', N'47610', N'44', 4),
    (N'18922', N'Kim Điền', N'Kim Dien', N'Xã Kim Điền', N'Kim Dien Commune', N'kim_dien', N'47623', N'44', 4),
    (N'18943', N'Kim Phú', N'Kim Phu', N'Xã Kim Phú', N'Kim Phu Commune', N'kim_phu', N'47624', N'44', 4),
    (N'18949', N'Đồng Lê', N'Dong Le', N'Xã Đồng Lê', N'Dong Le Commune', N'dong_le', N'47506', N'44', 4),
    (N'18952', N'Tuyên Sơn', N'Tuyen Son', N'Xã Tuyên Sơn', N'Tuyen Son Commune', N'tuyen_son', N'47526', N'44', 4),
    (N'18958', N'Tuyên Lâm', N'Tuyen Lam', N'Xã Tuyên Lâm', N'Tuyen Lam Commune', N'tuyen_lam', N'47527', N'44', 4),
    (N'18985', N'Tuyên Phú', N'Tuyen Phu', N'Xã Tuyên Phú', N'Tuyen Phu Commune', N'tuyen_phu', N'47528', N'44', 4),
    (N'18991', N'Tuyên Bình', N'Tuyen Binh', N'Xã Tuyên Bình', N'Tuyen Binh Commune', N'tuyen_binh', N'47529', N'44', 4),
    (N'18997', N'Tuyên Hoá', N'Tuyen Hoa', N'Xã Tuyên Hoá', N'Tuyen Hoa Commune', N'tuyen_hoa', N'47530', N'44', 4),
    (N'19009', N'Ba Đồn', N'Ba Don', N'Phường Ba Đồn', N'Ba Don Ward', N'ba_don', N'47306', N'44', 3),
    (N'19021', N'Phú Trạch', N'Phu Trach', N'Xã Phú Trạch', N'Phu Trach Commune', N'phu_trach', N'47427', N'44', 4),
    (N'19030', N'Trung Thuần', N'Trung Thuan', N'Xã Trung Thuần', N'Trung Thuan Commune', N'trung_thuan', N'47425', N'44', 4),
    (N'19033', N'Hoà Trạch', N'Hoa Trach', N'Xã Hoà Trạch', N'Hoa Trach Commune', N'hoa_trach', N'47426', N'44', 4),
    (N'19051', N'Tân Gianh', N'Tan Gianh', N'Xã Tân Gianh', N'Tan Gianh Commune', N'tan_gianh', N'47428', N'44', 4),
    (N'19057', N'Quảng Trạch', N'Quang Trach', N'Xã Quảng Trạch', N'Quang Trach Commune', N'quang_trach', N'47424', N'44', 4),
    (N'19066', N'Bắc Gianh', N'Bac Gianh', N'Phường Bắc Gianh', N'Bac Gianh Ward', N'bac_gianh', N'47322', N'44', 3),
    (N'19075', N'Nam Ba Đồn', N'Nam Ba Don', N'Xã Nam Ba Đồn', N'Nam Ba Don Commune', N'nam_ba_don', N'47323', N'44', 4),
    (N'19093', N'Nam Gianh', N'Nam Gianh', N'Xã Nam Gianh', N'Nam Gianh Commune', N'nam_gianh', N'47324', N'44', 4),
    (N'19111', N'Hoàn Lão', N'Hoan Lao', N'Xã Hoàn Lão', N'Hoan Lao Commune', N'hoan_lao', N'47206', N'44', 4),
    (N'19126', N'Bắc Trạch', N'Bac Trach', N'Xã Bắc Trạch', N'Bac Trach Commune', N'bac_trach', N'47212', N'44', 4),
    (N'19138', N'Phong Nha', N'Phong Nha', N'Xã Phong Nha', N'Phong Nha Commune', N'phong_nha', N'47232', N'44', 4),
    (N'19141', N'Bố Trạch', N'Bo Trach', N'Xã Bố Trạch', N'Bo Trach Commune', N'bo_trach', N'47237', N'44', 4),
    (N'19147', N'Thượng Trạch', N'Thuong Trach', N'Xã Thượng Trạch', N'Thuong Trach Commune', N'thuong_trach', N'47230', N'44', 4),
    (N'19159', N'Đông Trạch', N'Dong Trach', N'Xã Đông Trạch', N'Dong Trach Commune', N'dong_trach', N'47236', N'44', 4),
    (N'19198', N'Nam Trạch', N'Nam Trach', N'Xã Nam Trạch', N'Nam Trach Commune', N'nam_trach', N'47238', N'44', 4),
    (N'19204', N'Trường Sơn', N'Truong Son', N'Xã Trường Sơn', N'Truong Son Commune', N'truong_son', N'47720', N'44', 4),
    (N'19207', N'Quảng Ninh', N'Quang Ninh', N'Xã Quảng Ninh', N'Quang Ninh Commune', N'quang_ninh', N'47721', N'44', 4),
    (N'19225', N'Ninh Châu', N'Ninh Chau', N'Xã Ninh Châu', N'Ninh Chau Commune', N'ninh_chau', N'47722', N'44', 4),
    (N'19237', N'Trường Ninh', N'Truong Ninh', N'Xã Trường Ninh', N'Truong Ninh Commune', N'truong_ninh', N'47723', N'44', 4),
    (N'19246', N'Lệ Ninh', N'Le Ninh', N'Xã Lệ Ninh', N'Le Ninh Commune', N'le_ninh', N'47839', N'44', 4),
    (N'19249', N'Lệ Thuỷ', N'Le Thuy', N'Xã Lệ Thuỷ', N'Le Thuy Commune', N'le_thuy', N'47834', N'44', 4),
    (N'19255', N'Cam Hồng', N'Cam Hong', N'Xã Cam Hồng', N'Cam Hong Commune', N'cam_hong', N'47835', N'44', 4),
    (N'19288', N'Sen Ngư', N'Sen Ngu', N'Xã Sen Ngư', N'Sen Ngu Commune', N'sen_ngu', N'47836', N'44', 4),
    (N'19291', N'Tân Mỹ', N'Tan My', N'Xã Tân Mỹ', N'Tan My Commune', N'tan_my', N'47837', N'44', 4),
    (N'19309', N'Trường Phú', N'Truong Phu', N'Xã Trường Phú', N'Truong Phu Commune', N'truong_phu', N'47838', N'44', 4),
    (N'19318', N'Kim Ngân', N'Kim Ngan', N'Xã Kim Ngân', N'Kim Ngan Commune', N'kim_ngan', N'47840', N'44', 4),
    (N'19333', N'Đông Hà', N'Dong Ha', N'Phường Đông Hà', N'Dong Ha Ward', N'dong_ha', N'48115', N'44', 3),
    (N'19351', N'Nam Đông Hà', N'Nam Dong Ha', N'Phường Nam Đông Hà', N'Nam Dong Ha Ward', N'nam_dong_ha', N'48116', N'44', 3),
    (N'19360', N'Quảng Trị', N'Quang Tri', N'Phường Quảng Trị', N'Quang Tri Ward', N'quang_tri', N'48811', N'44', 3),
    (N'19363', N'Vĩnh Linh', N'Vinh Linh', N'Xã Vĩnh Linh', N'Vinh Linh Commune', N'vinh_linh', N'48428', N'44', 4),
    (N'19366', N'Bến Quan', N'Ben Quan', N'Xã Bến Quan', N'Ben Quan Commune', N'ben_quan', N'48423', N'44', 4),
    (N'19372', N'Vĩnh Hoàng', N'Vinh Hoang', N'Xã Vĩnh Hoàng', N'Vinh Hoang Commune', N'vinh_hoang', N'48429', N'44', 4),
    (N'19405', N'Vĩnh Thuỷ', N'Vinh Thuy', N'Xã Vĩnh Thuỷ', N'Vinh Thuy Commune', N'vinh_thuy', N'48424', N'44', 4),
    (N'19414', N'Cửa Tùng', N'Cua Tung', N'Xã Cửa Tùng', N'Cua Tung Commune', N'cua_tung', N'48419', N'44', 4),
    (N'19429', N'Khe Sanh', N'Khe Sanh', N'Xã Khe Sanh', N'Khe Sanh Commune', N'khe_sanh', N'48506', N'44', 4),
    (N'19432', N'Lao Bảo', N'Lao Bao', N'Xã Lao Bảo', N'Lao Bao Commune', N'lao_bao', N'48515', N'44', 4),
    (N'19435', N'Hướng Lập', N'Huong Lap', N'Xã Hướng Lập', N'Huong Lap Commune', N'huong_lap', N'48510', N'44', 4),
    (N'19441', N'Hướng Phùng', N'Huong Phung', N'Xã Hướng Phùng', N'Huong Phung Commune', N'huong_phung', N'48512', N'44', 4),
    (N'19462', N'Tân Lập', N'Tan Lap', N'Xã Tân Lập', N'Tan Lap Commune', N'tan_lap', N'48517', N'44', 4),
    (N'19483', N'A Dơi', N'A Doi', N'Xã A Dơi', N'A Doi Commune', N'a_doi', N'48526', N'44', 4),
    (N'19489', N'Lìa', N'Lia', N'Xã Lìa', N'Lia Commune', N'lia', N'48523', N'44', 4),
    (N'19495', N'Gio Linh', N'Gio Linh', N'Xã Gio Linh', N'Gio Linh Commune', N'gio_linh', N'48306', N'44', 4),
    (N'19496', N'Cửa Việt', N'Cua Viet', N'Xã Cửa Việt', N'Cua Viet Commune', N'cua_viet', N'48319', N'44', 4),
    (N'19501', N'Bến Hải', N'Ben Hai', N'Xã Bến Hải', N'Ben Hai Commune', N'ben_hai', N'48328', N'44', 4),
    (N'19537', N'Cồn Tiên', N'Con Tien', N'Xã Cồn Tiên', N'Con Tien Commune', N'con_tien', N'48327', N'44', 4),
    (N'19555', N'Hướng Hiệp', N'Huong Hiep', N'Xã Hướng Hiệp', N'Huong Hiep Commune', N'huong_hiep', N'48607', N'44', 4),
    (N'19564', N'Đakrông', N'Dakrong', N'Xã Đakrông', N'Dakrong Commune', N'dakrong', N'48608', N'44', 4),
    (N'19567', N'Ba Lòng', N'Ba Long', N'Xã Ba Lòng', N'Ba Long Commune', N'ba_long', N'48612', N'44', 4),
    (N'19588', N'Tà Rụt', N'Ta Rut', N'Xã Tà Rụt', N'Ta Rut Commune', N'ta_rut', N'48617', N'44', 4),
    (N'19594', N'La Lay', N'La Lay', N'Xã La Lay', N'La Lay Commune', N'la_lay', N'48620', N'44', 4),
    (N'19597', N'Cam Lộ', N'Cam Lo', N'Xã Cam Lộ', N'Cam Lo Commune', N'cam_lo', N'48206', N'44', 4),
    (N'19603', N'Hiếu Giang', N'Hieu Giang', N'Xã Hiếu Giang', N'Hieu Giang Commune', N'hieu_giang', N'48215', N'44', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'19624', N'Triệu Phong', N'Trieu Phong', N'Xã Triệu Phong', N'Trieu Phong Commune', N'trieu_phong', N'48725', N'44', 4),
    (N'19639', N'Nam Cửa Việt', N'Nam Cua Viet', N'Xã Nam Cửa Việt', N'Nam Cua Viet Commune', N'nam_cua_viet', N'48728', N'44', 4),
    (N'19645', N'Triệu Bình', N'Trieu Binh', N'Xã Triệu Bình', N'Trieu Binh Commune', N'trieu_binh', N'48727', N'44', 4),
    (N'19654', N'Triệu Cơ', N'Trieu Co', N'Xã Triệu Cơ', N'Trieu Co Commune', N'trieu_co', N'48711', N'44', 4),
    (N'19669', N'Ái Tử', N'Ai Tu', N'Xã Ái Tử', N'Ai Tu Commune', N'ai_tu', N'48726', N'44', 4),
    (N'19681', N'Diên Sanh', N'Dien Sanh', N'Xã Diên Sanh', N'Dien Sanh Commune', N'dien_sanh', N'48906', N'44', 4),
    (N'19699', N'Vĩnh Định', N'Vinh Dinh', N'Xã Vĩnh Định', N'Vinh Dinh Commune', N'vinh_dinh', N'48929', N'44', 4),
    (N'19702', N'Hải Lăng', N'Hai Lang', N'Xã Hải Lăng', N'Hai Lang Commune', N'hai_lang', N'48927', N'44', 4),
    (N'19735', N'Nam Hải Lăng', N'Nam Hai Lang', N'Xã Nam Hải Lăng', N'Nam Hai Lang Commune', N'nam_hai_lang', N'48928', N'44', 4),
    (N'19741', N'Mỹ Thuỷ', N'My Thuy', N'Xã Mỹ Thuỷ', N'My Thuy Commune', N'my_thuy', N'48926', N'44', 4),
    (N'19742', N'Cồn Cỏ', N'Con Co', N'Đặc khu Cồn Cỏ', N'Con Co Special administrative region', N'con_co', N'48956', N'44', 5),
    (N'19753', N'Phú Xuân', N'Phu Xuan', N'Phường Phú Xuân', N'Phu Xuan Ward', N'phu_xuan', N'49133', N'46', 3),
    (N'19774', N'Kim Long', N'Kim Long', N'Phường Kim Long', N'Kim Long Ward', N'kim_long', N'49122', N'46', 3),
    (N'19777', N'Vỹ Dạ', N'Vy Da', N'Phường Vỹ Dạ', N'Vy Da Ward', N'vy_da', N'49107', N'46', 3),
    (N'19789', N'Thuận Hoá', N'Thuan Hoa', N'Phường Thuận Hoá', N'Thuan Hoa Ward', N'thuan_hoa', N'49135', N'46', 3),
    (N'19804', N'Hương An', N'Huong An', N'Phường Hương An', N'Huong An Ward', N'huong_an', N'49136', N'46', 3),
    (N'19813', N'Thuỷ Xuân', N'Thuy Xuan', N'Phường Thuỷ Xuân', N'Thuy Xuan Ward', N'thuy_xuan', N'49131', N'46', 3),
    (N'19815', N'An Cựu', N'An Cuu', N'Phường An Cựu', N'An Cuu Ward', N'an_cuu', N'49129', N'46', 3),
    (N'19819', N'Phong Điền', N'Phong Dien', N'Phường Phong Điền', N'Phong Dien Ward', N'phong_dien', N'49322', N'46', 3),
    (N'19828', N'Phong Phú', N'Phong Phu', N'Phường Phong Phú', N'Phong Phu Ward', N'phong_phu', N'49309', N'46', 3),
    (N'19831', N'Phong Dinh', N'Phong Dinh', N'Phường Phong Dinh', N'Phong Dinh Ward', N'phong_dinh', N'49325', N'46', 3),
    (N'19858', N'Phong Thái', N'Phong Thai', N'Phường Phong Thái', N'Phong Thai Ward', N'phong_thai', N'49323', N'46', 3),
    (N'19867', N'Quảng Điền', N'Quang Dien', N'Xã Quảng Điền', N'Quang Dien Commune', N'quang_dien', N'49217', N'46', 4),
    (N'19873', N'Phong Quảng', N'Phong Quang', N'Phường Phong Quảng', N'Phong Quang Ward', N'phong_quang', N'49324', N'46', 3),
    (N'19885', N'Đan Điền', N'Dan Dien', N'Xã Đan Điền', N'Dan Dien Commune', N'dan_dien', N'49218', N'46', 4),
    (N'19900', N'Thuận An', N'Thuan An', N'Phường Thuận An', N'Thuan An Ward', N'thuan_an', N'49141', N'46', 3),
    (N'19909', N'Dương Nỗ', N'Duong No', N'Phường Dương Nỗ', N'Duong No Ward', N'duong_no', N'49142', N'46', 3),
    (N'19918', N'Phú Hồ', N'Phu Ho', N'Xã Phú Hồ', N'Phu Ho Commune', N'phu_ho', N'49925', N'46', 4),
    (N'19930', N'Mỹ Thượng', N'My Thuong', N'Phường Mỹ Thượng', N'My Thuong Ward', N'my_thuong', N'49927', N'46', 3),
    (N'19942', N'Phú Vang', N'Phu Vang', N'Xã Phú Vang', N'Phu Vang Commune', N'phu_vang', N'49929', N'46', 4),
    (N'19945', N'Phú Vinh', N'Phu Vinh', N'Xã Phú Vinh', N'Phu Vinh Commune', N'phu_vinh', N'49928', N'46', 4),
    (N'19960', N'Phú Bài', N'Phu Bai', N'Phường Phú Bài', N'Phu Bai Ward', N'phu_bai', N'49612', N'46', 3),
    (N'19969', N'Thanh Thuỷ', N'Thanh Thuy', N'Phường Thanh Thuỷ', N'Thanh Thuy Ward', N'thanh_thuy', N'49619', N'46', 3),
    (N'19975', N'Hương Thuỷ', N'Huong Thuy', N'Phường Hương Thuỷ', N'Huong Thuy Ward', N'huong_thuy', N'49620', N'46', 3),
    (N'19996', N'Hương Trà', N'Huong Tra', N'Phường Hương Trà', N'Huong Tra Ward', N'huong_tra', N'49422', N'46', 3),
    (N'20014', N'Hoá Châu', N'Hoa Chau', N'Phường Hoá Châu', N'Hoa Chau Ward', N'hoa_chau', N'49134', N'46', 3),
    (N'20017', N'Kim Trà', N'Kim Tra', N'Phường Kim Trà', N'Kim Tra Ward', N'kim_tra', N'49423', N'46', 3),
    (N'20035', N'Bình Điền', N'Binh Dien', N'Xã Bình Điền', N'Binh Dien Commune', N'binh_dien', N'49424', N'46', 4),
    (N'20044', N'A Lưới 2', N'A Luoi 2', N'Xã A Lưới 2', N'Commune A Luoi 2', N'a_luoi_2', N'49528', N'46', 4),
    (N'20050', N'A Lưới 5', N'A Luoi 5', N'Xã A Lưới 5', N'Commune A Luoi 5', N'a_luoi_5', N'49531', N'46', 4),
    (N'20056', N'A Lưới 1', N'A Luoi 1', N'Xã A Lưới 1', N'Commune A Luoi 1', N'a_luoi_1', N'49527', N'46', 4),
    (N'20071', N'A Lưới 3', N'A Luoi 3', N'Xã A Lưới 3', N'Commune A Luoi 3', N'a_luoi_3', N'49529', N'46', 4),
    (N'20101', N'A Lưới 4', N'A Luoi 4', N'Xã A Lưới 4', N'Commune A Luoi 4', N'a_luoi_4', N'49530', N'46', 4),
    (N'20107', N'Phú Lộc', N'Phu Loc', N'Xã Phú Lộc', N'Phu Loc Commune', N'phu_loc', N'49806', N'46', 4),
    (N'20122', N'Vinh Lộc', N'Vinh Loc', N'Xã Vinh Lộc', N'Vinh Loc Commune', N'vinh_loc', N'49824', N'46', 4),
    (N'20131', N'Hưng Lộc', N'Hung Loc', N'Xã Hưng Lộc', N'Hung Loc Commune', N'hung_loc', N'49828', N'46', 4),
    (N'20137', N'Chân Mây - Lăng Cô', N'Chan May - Lang Co', N'Xã Chân Mây - Lăng Cô', N'Chan May - Lang Co Commune', N'chan_may_lang_co', N'49825', N'46', 4),
    (N'20140', N'Lộc An', N'Loc An', N'Xã Lộc An', N'Loc An Commune', N'loc_an', N'49814', N'46', 4),
    (N'20161', N'Khe Tre', N'Khe Tre', N'Xã Khe Tre', N'Khe Tre Commune', N'khe_tre', N'49706', N'46', 4),
    (N'20179', N'Nam Đông', N'Nam Dong', N'Xã Nam Đông', N'Nam Dong Commune', N'nam_dong', N'49827', N'46', 4),
    (N'20182', N'Long Quảng', N'Long Quang', N'Xã Long Quảng', N'Long Quang Commune', N'long_quang', N'49826', N'46', 4),
    (N'20194', N'Hải Vân', N'Hai Van', N'Phường Hải Vân', N'Hai Van Ward', N'hai_van', N'50611', N'48', 3),
    (N'20197', N'Liên Chiểu', N'Lien Chieu', N'Phường Liên Chiểu', N'Lien Chieu Ward', N'lien_chieu', N'50612', N'48', 3),
    (N'20200', N'Hoà Khánh', N'Hoa Khanh', N'Phường Hoà Khánh', N'Hoa Khanh Ward', N'hoa_khanh', N'50613', N'48', 3),
    (N'20209', N'Thanh Khê', N'Thanh Khe', N'Phường Thanh Khê', N'Thanh Khe Ward', N'thanh_khe', N'50316', N'48', 3),
    (N'20242', N'Hải Châu', N'Hai Chau', N'Phường Hải Châu', N'Hai Chau Ward', N'hai_chau', N'50206', N'48', 3),
    (N'20257', N'Hoà Cường', N'Hoa Cuong', N'Phường Hoà Cường', N'Hoa Cuong Ward', N'hoa_cuong', N'50219', N'48', 3),
    (N'20260', N'Cẩm Lệ', N'Cam Le', N'Phường Cẩm Lệ', N'Cam Le Ward', N'cam_le', N'50712', N'48', 3),
    (N'20263', N'Sơn Trà', N'Son Tra', N'Phường Sơn Trà', N'Son Tra Ward', N'son_tra', N'50414', N'48', 3),
    (N'20275', N'An Hải', N'An Hai', N'Phường An Hải', N'An Hai Ward', N'an_hai', N'50413', N'48', 3),
    (N'20285', N'Ngũ Hành Sơn', N'Ngu Hanh Son', N'Phường Ngũ Hành Sơn', N'Ngu Hanh Son Ward', N'ngu_hanh_son', N'50510', N'48', 3),
    (N'20305', N'An Khê', N'An Khe', N'Phường An Khê', N'An Khe Ward', N'an_khe', N'50309', N'48', 3),
    (N'20308', N'Bà Nà', N'Ba Na', N'Xã Bà Nà', N'Ba Na Commune', N'ba_na', N'50818', N'48', 4),
    (N'20314', N'Hoà Xuân', N'Hoa Xuan', N'Phường Hoà Xuân', N'Hoa Xuan Ward', N'hoa_xuan', N'50707', N'48', 3),
    (N'20320', N'Hoà Vang', N'Hoa Vang', N'Xã Hoà Vang', N'Hoa Vang Commune', N'hoa_vang', N'50817', N'48', 4),
    (N'20332', N'Hoà Tiến', N'Hoa Tien', N'Xã Hoà Tiến', N'Hoa Tien Commune', N'hoa_tien', N'50814', N'48', 4),
    (N'20333', N'Hoàng Sa', N'Paracel', N'Đặc khu Hoàng Sa', N'Paracel Special administrative region', N'hoang_sa', N'50906', N'48', 5),
    (N'20335', N'Bàn Thạch', N'Ban Thach', N'Phường Bàn Thạch', N'Ban Thach Ward', N'ban_thach', N'51121', N'48', 3),
    (N'20341', N'Tam Kỳ', N'Tam Ky', N'Phường Tam Kỳ', N'Tam Ky Ward', N'tam_ky', N'51119', N'48', 3),
    (N'20350', N'Hương Trà', N'Huong Tra', N'Phường Hương Trà', N'Huong Tra Ward', N'huong_tra', N'51122', N'48', 3),
    (N'20356', N'Quảng Phú', N'Quang Phu', N'Phường Quảng Phú', N'Quang Phu Ward', N'quang_phu', N'51120', N'48', 3),
    (N'20364', N'Chiên Đàn', N'Chien Dan', N'Xã Chiên Đàn', N'Chien Dan Commune', N'chien_dan', N'52718', N'48', 4),
    (N'20380', N'Tây Hồ', N'Tay Ho', N'Xã Tây Hồ', N'Tay Ho Commune', N'tay_ho', N'52717', N'48', 4),
    (N'20392', N'Phú Ninh', N'Phu Ninh', N'Xã Phú Ninh', N'Phu Ninh Commune', N'phu_ninh', N'52719', N'48', 4),
    (N'20401', N'Hội An Tây', N'Hoi An Tay', N'Phường Hội An Tây', N'Hoi An Tay Ward', N'hoi_an_tay', N'51321', N'48', 3),
    (N'20410', N'Hội An', N'Hoi An', N'Phường Hội An', N'Hoi An Ward', N'hoi_an', N'51319', N'48', 3),
    (N'20413', N'Hội An Đông', N'Hoi An Dong', N'Phường Hội An Đông', N'Hoi An Dong Ward', N'hoi_an_dong', N'51320', N'48', 3),
    (N'20434', N'Tân Hiệp', N'Tan Hiep', N'Xã Tân Hiệp', N'Tan Hiep Commune', N'tan_hiep', N'51318', N'48', 4),
    (N'20443', N'Hùng Sơn', N'Hung Son', N'Xã Hùng Sơn', N'Hung Son Commune', N'hung_son', N'51817', N'48', 4),
    (N'20455', N'Tây Giang', N'Tay Giang', N'Xã Tây Giang', N'Tay Giang Commune', N'tay_giang', N'51816', N'48', 4),
    (N'20458', N'Avương', N'Avuong', N'Xã Avương', N'Avuong Commune', N'avuong', N'51807', N'48', 4),
    (N'20467', N'Đông Giang', N'Dong Giang', N'Xã Đông Giang', N'Dong Giang Commune', N'dong_giang', N'51717', N'48', 4),
    (N'20476', N'Sông Kôn', N'Song Kon', N'Xã Sông Kôn', N'Song Kon Commune', N'song_kon', N'51708', N'48', 4),
    (N'20485', N'Sông Vàng', N'Song Vang', N'Xã Sông Vàng', N'Song Vang Commune', N'song_vang', N'51718', N'48', 4),
    (N'20494', N'Bến Hiên', N'Ben Hien', N'Xã Bến Hiên', N'Ben Hien Commune', N'ben_hien', N'51719', N'48', 4),
    (N'20500', N'Đại Lộc', N'Dai Loc', N'Xã Đại Lộc', N'Dai Loc Commune', N'dai_loc', N'51624', N'48', 4),
    (N'20506', N'Thượng Đức', N'Thuong Duc', N'Xã Thượng Đức', N'Thuong Duc Commune', N'thuong_duc', N'51626', N'48', 4),
    (N'20515', N'Hà Nha', N'Ha Nha', N'Xã Hà Nha', N'Ha Nha Commune', N'ha_nha', N'51625', N'48', 4),
    (N'20539', N'Vu Gia', N'Vu Gia', N'Xã Vu Gia', N'Vu Gia Commune', N'vu_gia', N'51627', N'48', 4),
    (N'20542', N'Phú Thuận', N'Phu Thuan', N'Xã Phú Thuận', N'Phu Thuan Commune', N'phu_thuan', N'51628', N'48', 4),
    (N'20551', N'Điện Bàn', N'Dien Ban', N'Phường Điện Bàn', N'Dien Ban Ward', N'dien_ban', N'51426', N'48', 3),
    (N'20557', N'Điện Bàn Bắc', N'Dien Ban Bac', N'Phường Điện Bàn Bắc', N'Dien Ban Bac Ward', N'dien_ban_bac', N'51429', N'48', 3),
    (N'20569', N'Điện Bàn Tây', N'Dien Ban Tay', N'Xã Điện Bàn Tây', N'Dien Ban Tay Commune', N'dien_ban_tay', N'51430', N'48', 4),
    (N'20575', N'An Thắng', N'An Thang', N'Phường An Thắng', N'An Thang Ward', N'an_thang', N'51428', N'48', 3),
    (N'20579', N'Điện Bàn Đông', N'Dien Ban Dong', N'Phường Điện Bàn Đông', N'Dien Ban Dong Ward', N'dien_ban_dong', N'51427', N'48', 3),
    (N'20587', N'Gò Nổi', N'Go Noi', N'Xã Gò Nổi', N'Go Noi Commune', N'go_noi', N'51431', N'48', 4),
    (N'20599', N'Nam Phước', N'Nam Phuoc', N'Xã Nam Phước', N'Nam Phuoc Commune', N'nam_phuoc', N'51506', N'48', 4),
    (N'20611', N'Thu Bồn', N'Thu Bon', N'Xã Thu Bồn', N'Thu Bon Commune', N'thu_bon', N'51521', N'48', 4),
    (N'20623', N'Duy Xuyên', N'Duy Xuyen', N'Xã Duy Xuyên', N'Duy Xuyen Commune', N'duy_xuyen', N'51520', N'48', 4),
    (N'20635', N'Duy Nghĩa', N'Duy Nghia', N'Xã Duy Nghĩa', N'Duy Nghia Commune', N'duy_nghia', N'51510', N'48', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'20641', N'Quế Sơn', N'Que Son', N'Xã Quế Sơn', N'Que Son Commune', N'que_son', N'52121', N'48', 4),
    (N'20650', N'Xuân Phú', N'Xuan Phu', N'Xã Xuân Phú', N'Xuan Phu Commune', N'xuan_phu', N'52120', N'48', 4),
    (N'20656', N'Nông Sơn', N'Nong Son', N'Xã Nông Sơn', N'Nong Son Commune', N'nong_son', N'52123', N'48', 4),
    (N'20662', N'Quế Sơn Trung', N'Que Son Trung', N'Xã Quế Sơn Trung', N'Que Son Trung Commune', N'que_son_trung', N'52122', N'48', 4),
    (N'20669', N'Quế Phước', N'Que Phuoc', N'Xã Quế Phước', N'Que Phuoc Commune', N'que_phuoc', N'52124', N'48', 4),
    (N'20695', N'Thạnh Mỹ', N'Thanh My', N'Xã Thạnh Mỹ', N'Thanh My Commune', N'thanh_my', N'51906', N'48', 4),
    (N'20698', N'La Êê', N'La Ee', N'Xã La Êê', N'La Ee Commune', N'la_ee', N'51909', N'48', 4),
    (N'20704', N'La Dêê', N'La Dee', N'Xã La Dêê', N'La Dee Commune', N'la_dee', N'51911', N'48', 4),
    (N'20707', N'Nam Giang', N'Nam Giang', N'Xã Nam Giang', N'Nam Giang Commune', N'nam_giang', N'51919', N'48', 4),
    (N'20710', N'Bến Giằng', N'Ben Giang', N'Xã Bến Giằng', N'Ben Giang Commune', N'ben_giang', N'51918', N'48', 4),
    (N'20716', N'Đắc Pring', N'Dac Pring', N'Xã Đắc Pring', N'Dac Pring Commune', N'dac_pring', N'51915', N'48', 4),
    (N'20722', N'Khâm Đức', N'Kham Duc', N'Xã Khâm Đức', N'Kham Duc Commune', N'kham_duc', N'52306', N'48', 4),
    (N'20728', N'Phước Hiệp', N'Phuoc Hiep', N'Xã Phước Hiệp', N'Phuoc Hiep Commune', N'phuoc_hiep', N'52317', N'48', 4),
    (N'20734', N'Phước Năng', N'Phuoc Nang', N'Xã Phước Năng', N'Phuoc Nang Commune', N'phuoc_nang', N'52309', N'48', 4),
    (N'20740', N'Phước Chánh', N'Phuoc Chanh', N'Xã Phước Chánh', N'Phuoc Chanh Commune', N'phuoc_chanh', N'52311', N'48', 4),
    (N'20752', N'Phước Thành', N'Phuoc Thanh', N'Xã Phước Thành', N'Phuoc Thanh Commune', N'phuoc_thanh', N'52314', N'48', 4),
    (N'20767', N'Việt An', N'Viet An', N'Xã Việt An', N'Viet An Commune', N'viet_an', N'52219', N'48', 4),
    (N'20770', N'Phước Trà', N'Phuoc Tra', N'Xã Phước Trà', N'Phuoc Tra Commune', N'phuoc_tra', N'52214', N'48', 4),
    (N'20779', N'Hiệp Đức', N'Hiep Duc', N'Xã Hiệp Đức', N'Hiep Duc Commune', N'hiep_duc', N'52218', N'48', 4),
    (N'20791', N'Thăng Bình', N'Thang Binh', N'Xã Thăng Bình', N'Thang Binh Commune', N'thang_binh', N'51228', N'48', 4),
    (N'20794', N'Thăng An', N'Thang An', N'Xã Thăng An', N'Thang An Commune', N'thang_an', N'51229', N'48', 4),
    (N'20818', N'Đồng Dương', N'Dong Duong', N'Xã Đồng Dương', N'Dong Duong Commune', N'dong_duong', N'51233', N'48', 4),
    (N'20827', N'Thăng Phú', N'Thang Phu', N'Xã Thăng Phú', N'Thang Phu Commune', N'thang_phu', N'51232', N'48', 4),
    (N'20836', N'Thăng Trường', N'Thang Truong', N'Xã Thăng Trường', N'Thang Truong Commune', N'thang_truong', N'51230', N'48', 4),
    (N'20848', N'Thăng Điền', N'Thang Dien', N'Xã Thăng Điền', N'Thang Dien Commune', N'thang_dien', N'51231', N'48', 4),
    (N'20854', N'Tiên Phước', N'Tien Phuoc', N'Xã Tiên Phước', N'Tien Phuoc Commune', N'tien_phuoc', N'52622', N'48', 4),
    (N'20857', N'Sơn Cẩm Hà', N'Son Cam Ha', N'Xã Sơn Cẩm Hà', N'Son Cam Ha Commune', N'son_cam_ha', N'52624', N'48', 4),
    (N'20875', N'Lãnh Ngọc', N'Lanh Ngoc', N'Xã Lãnh Ngọc', N'Lanh Ngoc Commune', N'lanh_ngoc', N'52621', N'48', 4),
    (N'20878', N'Thạnh Bình', N'Thanh Binh', N'Xã Thạnh Bình', N'Thanh Binh Commune', N'thanh_binh', N'52623', N'48', 4),
    (N'20900', N'Trà My', N'Tra My', N'Xã Trà My', N'Tra My Commune', N'tra_my', N'52506', N'48', 4),
    (N'20908', N'Trà Liên', N'Tra Lien', N'Xã Trà Liên', N'Tra Lien Commune', N'tra_lien', N'52519', N'48', 4),
    (N'20920', N'Trà Đốc', N'Tra Doc', N'Xã Trà Đốc', N'Tra Doc Commune', N'tra_doc', N'52509', N'48', 4),
    (N'20923', N'Trà Tân', N'Tra Tan', N'Xã Trà Tân', N'Tra Tan Commune', N'tra_tan', N'52511', N'48', 4),
    (N'20929', N'Trà Giáp', N'Tra Giap', N'Xã Trà Giáp', N'Tra Giap Commune', N'tra_giap', N'52517', N'48', 4),
    (N'20938', N'Trà Leng', N'Tra Leng', N'Xã Trà Leng', N'Tra Leng Commune', N'tra_leng', N'52409', N'48', 4),
    (N'20941', N'Trà Tập', N'Tra Tap', N'Xã Trà Tập', N'Tra Tap Commune', N'tra_tap', N'52407', N'48', 4),
    (N'20944', N'Nam Trà My', N'Nam Tra My', N'Xã Nam Trà My', N'Nam Tra My Commune', N'nam_tra_my', N'52416', N'48', 4),
    (N'20950', N'Trà Linh', N'Tra Linh', N'Xã Trà Linh', N'Tra Linh Commune', N'tra_linh', N'52410', N'48', 4),
    (N'20959', N'Trà Vân', N'Tra Van', N'Xã Trà Vân', N'Tra Van Commune', N'tra_van', N'52414', N'48', 4),
    (N'20965', N'Núi Thành', N'Nui Thanh', N'Xã Núi Thành', N'Nui Thanh Commune', N'nui_thanh', N'52806', N'48', 4),
    (N'20971', N'Tam Xuân', N'Tam Xuan', N'Xã Tam Xuân', N'Tam Xuan Commune', N'tam_xuan', N'52826', N'48', 4),
    (N'20977', N'Đức Phú', N'Duc Phu', N'Xã Đức Phú', N'Duc Phu Commune', N'duc_phu', N'52825', N'48', 4),
    (N'20984', N'Tam Anh', N'Tam Anh', N'Xã Tam Anh', N'Tam Anh Commune', N'tam_anh', N'52824', N'48', 4),
    (N'20992', N'Tam Hải', N'Tam Hai', N'Xã Tam Hải', N'Tam Hai Commune', N'tam_hai', N'52809', N'48', 4),
    (N'21004', N'Tam Mỹ', N'Tam My', N'Xã Tam Mỹ', N'Tam My Commune', N'tam_my', N'52823', N'48', 4),
    (N'21025', N'Cẩm Thành', N'Cam Thanh', N'Phường Cẩm Thành', N'Cam Thanh Ward', N'cam_thanh', N'53129', N'51', 3),
    (N'21028', N'Nghĩa Lộ', N'Nghia Lo', N'Phường Nghĩa Lộ', N'Nghia Lo Ward', N'nghia_lo', N'53114', N'51', 3),
    (N'21034', N'An Phú', N'An Phu', N'Xã An Phú', N'An Phu Commune', N'an_phu', N'53122', N'51', 4),
    (N'21040', N'Bình Sơn', N'Binh Son', N'Xã Bình Sơn', N'Binh Son Commune', N'binh_son', N'53331', N'51', 4),
    (N'21061', N'Vạn Tường', N'Van Tuong', N'Xã Vạn Tường', N'Van Tuong Commune', N'van_tuong', N'53332', N'51', 4),
    (N'21085', N'Bình Minh', N'Binh Minh', N'Xã Bình Minh', N'Binh Minh Commune', N'binh_minh', N'53322', N'51', 4),
    (N'21100', N'Bình Chương', N'Binh Chuong', N'Xã Bình Chương', N'Binh Chuong Commune', N'binh_chuong', N'53312', N'51', 4),
    (N'21109', N'Đông Sơn', N'Dong Son', N'Xã Đông Sơn', N'Dong Son Commune', N'dong_son', N'53333', N'51', 4),
    (N'21115', N'Trà Bồng', N'Tra Bong', N'Xã Trà Bồng', N'Tra Bong Commune', N'tra_bong', N'53416', N'51', 4),
    (N'21124', N'Thanh Bồng', N'Thanh Bong', N'Xã Thanh Bồng', N'Thanh Bong Commune', N'thanh_bong', N'53420', N'51', 4),
    (N'21127', N'Đông Trà Bồng', N'Dong Tra Bong', N'Xã Đông Trà Bồng', N'Dong Tra Bong Commune', N'dong_tra_bong', N'53417', N'51', 4),
    (N'21136', N'Cà Đam', N'Ca Dam', N'Xã Cà Đam', N'Ca Dam Commune', N'ca_dam', N'53418', N'51', 4),
    (N'21154', N'Tây Trà', N'Tay Tra', N'Xã Tây Trà', N'Tay Tra Commune', N'tay_tra', N'53419', N'51', 4),
    (N'21157', N'Tây Trà Bồng', N'Tay Tra Bong', N'Xã Tây Trà Bồng', N'Tay Tra Bong Commune', N'tay_tra_bong', N'53421', N'51', 4),
    (N'21172', N'Trương Quang Trọng', N'Truong Quang Trong', N'Phường Trương Quang Trọng', N'Truong Quang Trong Ward', N'truong_quang_trong', N'53111', N'51', 3),
    (N'21181', N'Thọ Phong', N'Tho Phong', N'Xã Thọ Phong', N'Tho Phong Commune', N'tho_phong', N'53220', N'51', 4),
    (N'21196', N'Trường Giang', N'Truong Giang', N'Xã Trường Giang', N'Truong Giang Commune', N'truong_giang', N'53218', N'51', 4),
    (N'21205', N'Ba Gia', N'Ba Gia', N'Xã Ba Gia', N'Ba Gia Commune', N'ba_gia', N'53219', N'51', 4),
    (N'21211', N'Tịnh Khê', N'Tinh Khe', N'Xã Tịnh Khê', N'Tinh Khe Commune', N'tinh_khe', N'53125', N'51', 4),
    (N'21220', N'Sơn Tịnh', N'Son Tinh', N'Xã Sơn Tịnh', N'Son Tinh Commune', N'son_tinh', N'53217', N'51', 4),
    (N'21235', N'Tư Nghĩa', N'Tu Nghia', N'Xã Tư Nghĩa', N'Tu Nghia Commune', N'tu_nghia', N'53921', N'51', 4),
    (N'21238', N'Vệ Giang', N'Ve Giang', N'Xã Vệ Giang', N'Ve Giang Commune', N've_giang', N'53922', N'51', 4),
    (N'21244', N'Trà Giang', N'Tra Giang', N'Xã Trà Giang', N'Tra Giang Commune', N'tra_giang', N'53924', N'51', 4),
    (N'21250', N'Nghĩa Giang', N'Nghia Giang', N'Xã Nghĩa Giang', N'Nghia Giang Commune', N'nghia_giang', N'53923', N'51', 4),
    (N'21289', N'Sơn Hà', N'Son Ha', N'Xã Sơn Hà', N'Son Ha Commune', N'son_ha', N'53820', N'51', 4),
    (N'21292', N'Sơn Hạ', N'Son Ha', N'Xã Sơn Hạ', N'Son Ha Commune', N'son_ha', N'53815', N'51', 4),
    (N'21307', N'Sơn Linh', N'Son Linh', N'Xã Sơn Linh', N'Son Linh Commune', N'son_linh', N'53813', N'51', 4),
    (N'21319', N'Sơn Thuỷ', N'Son Thuy', N'Xã Sơn Thuỷ', N'Son Thuy Commune', N'son_thuy', N'53817', N'51', 4),
    (N'21325', N'Sơn Kỳ', N'Son Ky', N'Xã Sơn Kỳ', N'Son Ky Commune', N'son_ky', N'53818', N'51', 4),
    (N'21334', N'Sơn Tây Thượng', N'Son Tay Thuong', N'Xã Sơn Tây Thượng', N'Son Tay Thuong Commune', N'son_tay_thuong', N'53616', N'51', 4),
    (N'21340', N'Sơn Tây', N'Son Tay', N'Xã Sơn Tây', N'Son Tay Commune', N'son_tay', N'53615', N'51', 4),
    (N'21343', N'Sơn Tây Hạ', N'Son Tay Ha', N'Xã Sơn Tây Hạ', N'Son Tay Ha Commune', N'son_tay_ha', N'53617', N'51', 4),
    (N'21349', N'Sơn Mai', N'Son Mai', N'Xã Sơn Mai', N'Son Mai Commune', N'son_mai', N'53712', N'51', 4),
    (N'21361', N'Minh Long', N'Minh Long', N'Xã Minh Long', N'Minh Long Commune', N'minh_long', N'53711', N'51', 4),
    (N'21364', N'Nghĩa Hành', N'Nghia Hanh', N'Xã Nghĩa Hành', N'Nghia Hanh Commune', N'nghia_hanh', N'54018', N'51', 4),
    (N'21370', N'Phước Giang', N'Phuoc Giang', N'Xã Phước Giang', N'Phuoc Giang Commune', N'phuoc_giang', N'54021', N'51', 4),
    (N'21385', N'Đình Cương', N'Dinh Cuong', N'Xã Đình Cương', N'Dinh Cuong Commune', N'dinh_cuong', N'54019', N'51', 4),
    (N'21388', N'Thiện Tín', N'Thien Tin', N'Xã Thiện Tín', N'Thien Tin Commune', N'thien_tin', N'54020', N'51', 4),
    (N'21400', N'Mộ Đức', N'Mo Duc', N'Xã Mộ Đức', N'Mo Duc Commune', N'mo_duc', N'54119', N'51', 4),
    (N'21409', N'Long Phụng', N'Long Phung', N'Xã Long Phụng', N'Long Phung Commune', N'long_phung', N'54120', N'51', 4),
    (N'21421', N'Mỏ Cày', N'Mo Cay', N'Xã Mỏ Cày', N'Mo Cay Commune', N'mo_cay', N'54121', N'51', 4),
    (N'21433', N'Lân Phong', N'Lan Phong', N'Xã Lân Phong', N'Lan Phong Commune', N'lan_phong', N'54122', N'51', 4),
    (N'21439', N'Đức Phổ', N'Duc Pho', N'Phường Đức Phổ', N'Duc Pho Ward', N'duc_pho', N'54321', N'51', 3),
    (N'21451', N'Trà Câu', N'Tra Cau', N'Phường Trà Câu', N'Tra Cau Ward', N'tra_cau', N'54322', N'51', 3),
    (N'21457', N'Nguyễn Nghiêm', N'Nguyen Nghiem', N'Xã Nguyễn Nghiêm', N'Nguyen Nghiem Commune', N'nguyen_nghiem', N'54323', N'51', 4),
    (N'21472', N'Khánh Cường', N'Khanh Cuong', N'Xã Khánh Cường', N'Khanh Cuong Commune', N'khanh_cuong', N'54324', N'51', 4),
    (N'21478', N'Sa Huỳnh', N'Sa Huynh', N'Phường Sa Huỳnh', N'Sa Huynh Ward', N'sa_huynh', N'54325', N'51', 3),
    (N'21484', N'Ba Tơ', N'Ba To', N'Xã Ba Tơ', N'Ba To Commune', N'ba_to', N'54206', N'51', 4),
    (N'21490', N'Ba Vinh', N'Ba Vinh', N'Xã Ba Vinh', N'Ba Vinh Commune', N'ba_vinh', N'54216', N'51', 4),
    (N'21496', N'Ba Động', N'Ba Dong', N'Xã Ba Động', N'Ba Dong Commune', N'ba_dong', N'54214', N'51', 4),
    (N'21499', N'Ba Dinh', N'Ba Dinh', N'Xã Ba Dinh', N'Ba Dinh Commune', N'ba_dinh', N'54209', N'51', 4),
    (N'21520', N'Đặng Thuỳ Trâm', N'Dang Thuy Tram', N'Xã Đặng Thuỳ Trâm', N'Dang Thuy Tram Commune', N'dang_thuy_tram', N'54226', N'51', 4),
    (N'21523', N'Ba Tô', N'Ba To', N'Xã Ba Tô', N'Ba To Commune', N'ba_to', N'54222', N'51', 4),
    (N'21529', N'Ba Vì', N'Ba Vi', N'Xã Ba Vì', N'Ba Vi Commune', N'ba_vi', N'54221', N'51', 4),
    (N'21538', N'Ba Xa', N'Ba Xa', N'Xã Ba Xa', N'Ba Xa Commune', N'ba_xa', N'54223', N'51', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'21548', N'Lý Sơn', N'Ly Son', N'Đặc khu Lý Sơn', N'Ly Son Special administrative region', N'ly_son', N'54409', N'51', 5),
    (N'21553', N'Quy Nhơn Bắc', N'Quy Nhon Bac', N'Phường Quy Nhơn Bắc', N'Quy Nhon Bac Ward', N'quy_nhon_bac', N'55129', N'52', 3),
    (N'21583', N'Quy Nhơn', N'Quy Nhon', N'Phường Quy Nhơn', N'Quy Nhon Ward', N'quy_nhon', N'55127', N'52', 3),
    (N'21589', N'Quy Nhơn Tây', N'Quy Nhon Tay', N'Phường Quy Nhơn Tây', N'Quy Nhon Tay Ward', N'quy_nhon_tay', N'55130', N'52', 3),
    (N'21592', N'Quy Nhơn Nam', N'Quy Nhon Nam', N'Phường Quy Nhơn Nam', N'Quy Nhon Nam Ward', N'quy_nhon_nam', N'55131', N'52', 3),
    (N'21601', N'Quy Nhơn Đông', N'Quy Nhon Dong', N'Phường Quy Nhơn Đông', N'Quy Nhon Dong Ward', N'quy_nhon_dong', N'55128', N'52', 3),
    (N'21607', N'Nhơn Châu', N'Nhon Chau', N'Xã Nhơn Châu', N'Nhon Chau Commune', N'nhon_chau', N'55126', N'52', 4),
    (N'21609', N'An Lão', N'An Lao', N'Xã An Lão', N'An Lao Commune', N'an_lao', N'55506', N'52', 4),
    (N'21616', N'An Vinh', N'An Vinh', N'Xã An Vinh', N'An Vinh Commune', N'an_vinh', N'55510', N'52', 4),
    (N'21622', N'An Toàn', N'An Toan', N'Xã An Toàn', N'An Toan Commune', N'an_toan', N'55514', N'52', 4),
    (N'21628', N'An Hoà', N'An Hoa', N'Xã An Hoà', N'An Hoa Commune', N'an_hoa', N'55513', N'52', 4),
    (N'21637', N'Tam Quan', N'Tam Quan', N'Phường Tam Quan', N'Tam Quan Ward', N'tam_quan', N'55417', N'52', 3),
    (N'21640', N'Bồng Sơn', N'Bong Son', N'Phường Bồng Sơn', N'Bong Son Ward', N'bong_son', N'55406', N'52', 3),
    (N'21655', N'Hoài Nhơn Bắc', N'Hoai Nhon Bac', N'Phường Hoài Nhơn Bắc', N'Hoai Nhon Bac Ward', N'hoai_nhon_bac', N'55425', N'52', 3),
    (N'21661', N'Hoài Nhơn Tây', N'Hoai Nhon Tay', N'Phường Hoài Nhơn Tây', N'Hoai Nhon Tay Ward', N'hoai_nhon_tay', N'55426', N'52', 3),
    (N'21664', N'Hoài Nhơn', N'Hoai Nhon', N'Phường Hoài Nhơn', N'Hoai Nhon Ward', N'hoai_nhon', N'55423', N'52', 3),
    (N'21670', N'Hoài Nhơn Đông', N'Hoai Nhon Dong', N'Phường Hoài Nhơn Đông', N'Hoai Nhon Dong Ward', N'hoai_nhon_dong', N'55424', N'52', 3),
    (N'21673', N'Hoài Nhơn Nam', N'Hoai Nhon Nam', N'Phường Hoài Nhơn Nam', N'Hoai Nhon Nam Ward', N'hoai_nhon_nam', N'55427', N'52', 3),
    (N'21688', N'Hoài Ân', N'Hoai An', N'Xã Hoài Ân', N'Hoai An Commune', N'hoai_an', N'55621', N'52', 4),
    (N'21697', N'Ân Hảo', N'An Hao', N'Xã Ân Hảo', N'An Hao Commune', N'an_hao', N'55625', N'52', 4),
    (N'21703', N'Vạn Đức', N'Van Duc', N'Xã Vạn Đức', N'Van Duc Commune', N'van_duc', N'55624', N'52', 4),
    (N'21715', N'Ân Tường', N'An Tuong', N'Xã Ân Tường', N'An Tuong Commune', N'an_tuong', N'55622', N'52', 4),
    (N'21727', N'Kim Sơn', N'Kim Son', N'Xã Kim Sơn', N'Kim Son Commune', N'kim_son', N'55623', N'52', 4),
    (N'21730', N'Phù Mỹ', N'Phu My', N'Xã Phù Mỹ', N'Phu My Commune', N'phu_my', N'55356', N'52', 4),
    (N'21733', N'Bình Dương', N'Binh Duong', N'Xã Bình Dương', N'Binh Duong Commune', N'binh_duong', N'55372', N'52', 4),
    (N'21739', N'Phù Mỹ Bắc', N'Phu My Bac', N'Xã Phù Mỹ Bắc', N'Phu My Bac Commune', N'phu_my_bac', N'55377', N'52', 4),
    (N'21751', N'Phù Mỹ Đông', N'Phu My Dong', N'Xã Phù Mỹ Đông', N'Phu My Dong Commune', N'phu_my_dong', N'55376', N'52', 4),
    (N'21757', N'Phù Mỹ Tây', N'Phu My Tay', N'Xã Phù Mỹ Tây', N'Phu My Tay Commune', N'phu_my_tay', N'55378', N'52', 4),
    (N'21769', N'An Lương', N'An Luong', N'Xã An Lương', N'An Luong Commune', N'an_luong', N'55375', N'52', 4),
    (N'21775', N'Phù Mỹ Nam', N'Phu My Nam', N'Xã Phù Mỹ Nam', N'Phu My Nam Commune', N'phu_my_nam', N'55379', N'52', 4),
    (N'21786', N'Vĩnh Thạnh', N'Vinh Thanh', N'Xã Vĩnh Thạnh', N'Vinh Thanh Commune', N'vinh_thanh', N'55706', N'52', 4),
    (N'21787', N'Vĩnh Sơn', N'Vinh Son', N'Xã Vĩnh Sơn', N'Vinh Son Commune', N'vinh_son', N'55714', N'52', 4),
    (N'21796', N'Vĩnh Thịnh', N'Vinh Thinh', N'Xã Vĩnh Thịnh', N'Vinh Thinh Commune', N'vinh_thinh', N'55707', N'52', 4),
    (N'21805', N'Vĩnh Quang', N'Vinh Quang', N'Xã Vĩnh Quang', N'Vinh Quang Commune', N'vinh_quang', N'55711', N'52', 4),
    (N'21808', N'Tây Sơn', N'Tay Son', N'Xã Tây Sơn', N'Tay Son Commune', N'tay_son', N'55821', N'52', 4),
    (N'21817', N'Bình Hiệp', N'Binh Hiep', N'Xã Bình Hiệp', N'Binh Hiep Commune', N'binh_hiep', N'55824', N'52', 4),
    (N'21820', N'Bình Khê', N'Binh Khe', N'Xã Bình Khê', N'Binh Khe Commune', N'binh_khe', N'55822', N'52', 4),
    (N'21829', N'Bình An', N'Binh An', N'Xã Bình An', N'Binh An Commune', N'binh_an', N'55825', N'52', 4),
    (N'21835', N'Bình Phú', N'Binh Phu', N'Xã Bình Phú', N'Binh Phu Commune', N'binh_phu', N'55823', N'52', 4),
    (N'21853', N'Phù Cát', N'Phu Cat', N'Xã Phù Cát', N'Phu Cat Commune', N'phu_cat', N'55324', N'52', 4),
    (N'21859', N'Đề Gi', N'De Gi', N'Xã Đề Gi', N'De Gi Commune', N'de_gi', N'55327', N'52', 4),
    (N'21868', N'Hội Sơn', N'Hoi Son', N'Xã Hội Sơn', N'Hoi Son Commune', N'hoi_son', N'55329', N'52', 4),
    (N'21871', N'Hoà Hội', N'Hoa Hoi', N'Xã Hoà Hội', N'Hoa Hoi Commune', N'hoa_hoi', N'55328', N'52', 4),
    (N'21880', N'Cát Tiến', N'Cat Tien', N'Xã Cát Tiến', N'Cat Tien Commune', N'cat_tien', N'55319', N'52', 4),
    (N'21892', N'Xuân An', N'Xuan An', N'Xã Xuân An', N'Xuan An Commune', N'xuan_an', N'55325', N'52', 4),
    (N'21901', N'Ngô Mây', N'Ngo May', N'Xã Ngô Mây', N'Ngo May Commune', N'ngo_may', N'55326', N'52', 4),
    (N'21907', N'Bình Định', N'Binh Dinh', N'Phường Bình Định', N'Binh Dinh Ward', N'binh_dinh', N'55256', N'52', 3),
    (N'21910', N'An Nhơn', N'An Nhon', N'Phường An Nhơn', N'An Nhon Ward', N'an_nhon', N'55271', N'52', 3),
    (N'21925', N'An Nhơn Bắc', N'An Nhon Bac', N'Phường An Nhơn Bắc', N'An Nhon Bac Ward', N'an_nhon_bac', N'55273', N'52', 3),
    (N'21934', N'An Nhơn Đông', N'An Nhon Dong', N'Phường An Nhơn Đông', N'An Nhon Dong Ward', N'an_nhon_dong', N'55272', N'52', 3),
    (N'21940', N'An Nhơn Tây', N'An Nhon Tay', N'Xã An Nhơn Tây', N'An Nhon Tay Commune', N'an_nhon_tay', N'55274', N'52', 4),
    (N'21943', N'An Nhơn Nam', N'An Nhon Nam', N'Phường An Nhơn Nam', N'An Nhon Nam Ward', N'an_nhon_nam', N'55275', N'52', 3),
    (N'21952', N'Tuy Phước', N'Tuy Phuoc', N'Xã Tuy Phước', N'Tuy Phuoc Commune', N'tuy_phuoc', N'55206', N'52', 4),
    (N'21964', N'Tuy Phước Bắc', N'Tuy Phuoc Bac', N'Xã Tuy Phước Bắc', N'Tuy Phuoc Bac Commune', N'tuy_phuoc_bac', N'55220', N'52', 4),
    (N'21970', N'Tuy Phước Đông', N'Tuy Phuoc Dong', N'Xã Tuy Phước Đông', N'Tuy Phuoc Dong Commune', N'tuy_phuoc_dong', N'55219', N'52', 4),
    (N'21985', N'Tuy Phước Tây', N'Tuy Phuoc Tay', N'Xã Tuy Phước Tây', N'Tuy Phuoc Tay Commune', N'tuy_phuoc_tay', N'55221', N'52', 4),
    (N'21994', N'Vân Canh', N'Van Canh', N'Xã Vân Canh', N'Van Canh Commune', N'van_canh', N'55906', N'52', 4),
    (N'21997', N'Canh Liên', N'Canh Lien', N'Xã Canh Liên', N'Canh Lien Commune', N'canh_lien', N'55912', N'52', 4),
    (N'22006', N'Canh Vinh', N'Canh Vinh', N'Xã Canh Vinh', N'Canh Vinh Commune', N'canh_vinh', N'55911', N'52', 4),
    (N'22015', N'Tuy Hoà', N'Tuy Hoa', N'Phường Tuy Hoà', N'Tuy Hoa Ward', N'tuy_hoa', N'56122', N'66', 3),
    (N'22045', N'Bình Kiến', N'Binh Kien', N'Phường Bình Kiến', N'Binh Kien Ward', N'binh_kien', N'56119', N'66', 3),
    (N'22051', N'Sông Cầu', N'Song Cau', N'Phường Sông Cầu', N'Song Cau Ward', N'song_cau', N'56320', N'66', 3),
    (N'22057', N'Xuân Lộc', N'Xuan Loc', N'Xã Xuân Lộc', N'Xuan Loc Commune', N'xuan_loc', N'56318', N'66', 4),
    (N'22060', N'Xuân Cảnh', N'Xuan Canh', N'Xã Xuân Cảnh', N'Xuan Canh Commune', N'xuan_canh', N'56315', N'66', 4),
    (N'22075', N'Xuân Thọ', N'Xuan Tho', N'Xã Xuân Thọ', N'Xuan Tho Commune', N'xuan_tho', N'56321', N'66', 4),
    (N'22076', N'Xuân Đài', N'Xuan Dai', N'Phường Xuân Đài', N'Xuan Dai Ward', N'xuan_dai', N'56308', N'66', 3),
    (N'22081', N'Đồng Xuân', N'Dong Xuan', N'Xã Đồng Xuân', N'Dong Xuan Commune', N'dong_xuan', N'56417', N'66', 4),
    (N'22090', N'Xuân Lãnh', N'Xuan Lanh', N'Xã Xuân Lãnh', N'Xuan Lanh Commune', N'xuan_lanh', N'56415', N'66', 4),
    (N'22096', N'Phú Mỡ', N'Phu Mo', N'Xã Phú Mỡ', N'Phu Mo Commune', N'phu_mo', N'56416', N'66', 4),
    (N'22111', N'Xuân Phước', N'Xuan Phuoc', N'Xã Xuân Phước', N'Xuan Phuoc Commune', N'xuan_phuoc', N'56410', N'66', 4),
    (N'22114', N'Tuy An Bắc', N'Tuy An Bac', N'Xã Tuy An Bắc', N'Tuy An Bac Commune', N'tuy_an_bac', N'56222', N'66', 4),
    (N'22120', N'Tuy An Đông', N'Tuy An Dong', N'Xã Tuy An Đông', N'Tuy An Dong Commune', N'tuy_an_dong', N'56223', N'66', 4),
    (N'22132', N'Tuy An Tây', N'Tuy An Tay', N'Xã Tuy An Tây', N'Tuy An Tay Commune', N'tuy_an_tay', N'56226', N'66', 4),
    (N'22147', N'Ô Loan', N'O Loan', N'Xã Ô Loan', N'O Loan Commune', N'o_loan', N'56224', N'66', 4),
    (N'22153', N'Tuy An Nam', N'Tuy An Nam', N'Xã Tuy An Nam', N'Tuy An Nam Commune', N'tuy_an_nam', N'56225', N'66', 4),
    (N'22165', N'Sơn Hoà', N'Son Hoa', N'Xã Sơn Hoà', N'Son Hoa Commune', N'son_hoa', N'56520', N'66', 4),
    (N'22171', N'Tây Sơn', N'Tay Son', N'Xã Tây Sơn', N'Tay Son Commune', N'tay_son', N'56522', N'66', 4),
    (N'22177', N'Vân Hoà', N'Van Hoa', N'Xã Vân Hoà', N'Van Hoa Commune', N'van_hoa', N'56521', N'66', 4),
    (N'22192', N'Suối Trai', N'Suoi Trai', N'Xã Suối Trai', N'Suoi Trai Commune', N'suoi_trai', N'56518', N'66', 4),
    (N'22207', N'Sông Hinh', N'Song Hinh', N'Xã Sông Hinh', N'Song Hinh Commune', N'song_hinh', N'56611', N'66', 4),
    (N'22222', N'Đức Bình', N'Duc Binh', N'Xã Đức Bình', N'Duc Binh Commune', N'duc_binh', N'56618', N'66', 4),
    (N'22225', N'Ea Bá', N'Ea Ba', N'Xã Ea Bá', N'Ea Ba Commune', N'ea_ba', N'56615', N'66', 4),
    (N'22237', N'Ea Ly', N'Ea Ly', N'Xã Ea Ly', N'Ea Ly Commune', N'ea_ly', N'56614', N'66', 4),
    (N'22240', N'Phú Yên', N'Phu Yen', N'Phường Phú Yên', N'Phu Yen Ward', N'phu_yen', N'56123', N'66', 3),
    (N'22250', N'Sơn Thành', N'Son Thanh', N'Xã Sơn Thành', N'Son Thanh Commune', N'son_thanh', N'56719', N'66', 4),
    (N'22255', N'Tây Hoà', N'Tay Hoa', N'Xã Tây Hoà', N'Tay Hoa Commune', N'tay_hoa', N'56717', N'66', 4),
    (N'22258', N'Đông Hoà', N'Dong Hoa', N'Phường Đông Hoà', N'Dong Hoa Ward', N'dong_hoa', N'56816', N'66', 3),
    (N'22261', N'Hoà Hiệp', N'Hoa Hiep', N'Phường Hoà Hiệp', N'Hoa Hiep Ward', N'hoa_hiep', N'56817', N'66', 3),
    (N'22276', N'Hoà Thịnh', N'Hoa Thinh', N'Xã Hoà Thịnh', N'Hoa Thinh Commune', N'hoa_thinh', N'56710', N'66', 4),
    (N'22285', N'Hoà Mỹ', N'Hoa My', N'Xã Hoà Mỹ', N'Hoa My Commune', N'hoa_my', N'56718', N'66', 4),
    (N'22291', N'Hoà Xuân', N'Hoa Xuan', N'Xã Hoà Xuân', N'Hoa Xuan Commune', N'hoa_xuan', N'56818', N'66', 4),
    (N'22303', N'Phú Hoà 2', N'Phu Hoa 2', N'Xã Phú Hoà 2', N'Commune Phu Hoa 2', N'phu_hoa_2', N'56916', N'66', 4),
    (N'22319', N'Phú Hoà 1', N'Phu Hoa 1', N'Xã Phú Hoà 1', N'Commune Phu Hoa 1', N'phu_hoa_1', N'56915', N'66', 4),
    (N'22333', N'Bắc Nha Trang', N'Bac Nha Trang', N'Phường Bắc Nha Trang', N'Bac Nha Trang Ward', N'bac_nha_trang', N'57134', N'56', 3),
    (N'22366', N'Nha Trang', N'Nha Trang', N'Phường Nha Trang', N'Nha Trang Ward', N'nha_trang', N'57133', N'56', 3),
    (N'22390', N'Tây Nha Trang', N'Tay Nha Trang', N'Phường Tây Nha Trang', N'Tay Nha Trang Ward', N'tay_nha_trang', N'57135', N'56', 3),
    (N'22402', N'Nam Nha Trang', N'Nam Nha Trang', N'Phường Nam Nha Trang', N'Nam Nha Trang Ward', N'nam_nha_trang', N'57136', N'56', 3),
    (N'22411', N'Bắc Cam Ranh', N'Bac Cam Ranh', N'Phường Bắc Cam Ranh', N'Bac Cam Ranh Ward', N'bac_cam_ranh', N'57822', N'56', 3),
    (N'22420', N'Cam Ranh', N'Cam Ranh', N'Phường Cam Ranh', N'Cam Ranh Ward', N'cam_ranh', N'57821', N'56', 3),
    (N'22423', N'Ba Ngòi', N'Ba Ngoi', N'Phường Ba Ngòi', N'Ba Ngoi Ward', N'ba_ngoi', N'57811', N'56', 3)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'22432', N'Cam Linh', N'Cam Linh', N'Phường Cam Linh', N'Cam Linh Ward', N'cam_linh', N'57809', N'56', 3),
    (N'22435', N'Cam Hiệp', N'Cam Hiep', N'Xã Cam Hiệp', N'Cam Hiep Commune', N'cam_hiep', N'57622', N'56', 4),
    (N'22453', N'Cam Lâm', N'Cam Lam', N'Xã Cam Lâm', N'Cam Lam Commune', N'cam_lam', N'57620', N'56', 4),
    (N'22465', N'Cam An', N'Cam An', N'Xã Cam An', N'Cam An Commune', N'cam_an', N'57623', N'56', 4),
    (N'22480', N'Nam Cam Ranh', N'Nam Cam Ranh', N'Xã Nam Cam Ranh', N'Nam Cam Ranh Commune', N'nam_cam_ranh', N'57823', N'56', 4),
    (N'22489', N'Vạn Ninh', N'Van Ninh', N'Xã Vạn Ninh', N'Van Ninh Commune', N'van_ninh', N'57219', N'56', 4),
    (N'22498', N'Tu Bông', N'Tu Bong', N'Xã Tu Bông', N'Tu Bong Commune', N'tu_bong', N'57220', N'56', 4),
    (N'22504', N'Đại Lãnh', N'Dai Lanh', N'Xã Đại Lãnh', N'Dai Lanh Commune', N'dai_lanh', N'57216', N'56', 4),
    (N'22516', N'Vạn Thắng', N'Van Thang', N'Xã Vạn Thắng', N'Van Thang Commune', N'van_thang', N'57212', N'56', 4),
    (N'22525', N'Vạn Hưng', N'Van Hung', N'Xã Vạn Hưng', N'Van Hung Commune', N'van_hung', N'57207', N'56', 4),
    (N'22528', N'Ninh Hoà', N'Ninh Hoa', N'Phường Ninh Hoà', N'Ninh Hoa Ward', N'ninh_hoa', N'57333', N'56', 3),
    (N'22546', N'Bắc Ninh Hoà', N'Bac Ninh Hoa', N'Xã Bắc Ninh Hoà', N'Bac Ninh Hoa Commune', N'bac_ninh_hoa', N'57336', N'56', 4),
    (N'22552', N'Tây Ninh Hoà', N'Tay Ninh Hoa', N'Xã Tây Ninh Hoà', N'Tay Ninh Hoa Commune', N'tay_ninh_hoa', N'57337', N'56', 4),
    (N'22558', N'Hoà Trí', N'Hoa Tri', N'Xã Hoà Trí', N'Hoa Tri Commune', N'hoa_tri', N'57340', N'56', 4),
    (N'22561', N'Đông Ninh Hoà', N'Dong Ninh Hoa', N'Phường Đông Ninh Hoà', N'Dong Ninh Hoa Ward', N'dong_ninh_hoa', N'57335', N'56', 3),
    (N'22576', N'Tân Định', N'Tan Dinh', N'Xã Tân Định', N'Tan Dinh Commune', N'tan_dinh', N'57339', N'56', 4),
    (N'22591', N'Hoà Thắng', N'Hoa Thang', N'Phường Hoà Thắng', N'Hoa Thang Ward', N'hoa_thang', N'57334', N'56', 3),
    (N'22597', N'Nam Ninh Hoà', N'Nam Ninh Hoa', N'Xã Nam Ninh Hoà', N'Nam Ninh Hoa Commune', N'nam_ninh_hoa', N'57338', N'56', 4),
    (N'22609', N'Khánh Vĩnh', N'Khanh Vinh', N'Xã Khánh Vĩnh', N'Khanh Vinh Commune', N'khanh_vinh', N'57406', N'56', 4),
    (N'22612', N'Trung Khánh Vĩnh', N'Trung Khanh Vinh', N'Xã Trung Khánh Vĩnh', N'Trung Khanh Vinh Commune', N'trung_khanh_vinh', N'57421', N'56', 4),
    (N'22615', N'Bắc Khánh Vĩnh', N'Bac Khanh Vinh', N'Xã Bắc Khánh Vĩnh', N'Bac Khanh Vinh Commune', N'bac_khanh_vinh', N'57420', N'56', 4),
    (N'22624', N'Tây Khánh Vĩnh', N'Tay Khanh Vinh', N'Xã Tây Khánh Vĩnh', N'Tay Khanh Vinh Commune', N'tay_khanh_vinh', N'57422', N'56', 4),
    (N'22648', N'Nam Khánh Vĩnh', N'Nam Khanh Vinh', N'Xã Nam Khánh Vĩnh', N'Nam Khanh Vinh Commune', N'nam_khanh_vinh', N'57423', N'56', 4),
    (N'22651', N'Diên Khánh', N'Dien Khanh', N'Xã Diên Khánh', N'Dien Khanh Commune', N'dien_khanh', N'57506', N'56', 4),
    (N'22657', N'Diên Điền', N'Dien Dien', N'Xã Diên Điền', N'Dien Dien Commune', N'dien_dien', N'57508', N'56', 4),
    (N'22660', N'Diên Lâm', N'Dien Lam', N'Xã Diên Lâm', N'Dien Lam Commune', N'dien_lam', N'57510', N'56', 4),
    (N'22672', N'Diên Thọ', N'Dien Tho', N'Xã Diên Thọ', N'Dien Tho Commune', N'dien_tho', N'57513', N'56', 4),
    (N'22678', N'Diên Lạc', N'Dien Lac', N'Xã Diên Lạc', N'Dien Lac Commune', N'dien_lac', N'57519', N'56', 4),
    (N'22702', N'Suối Hiệp', N'Suoi Hiep', N'Xã Suối Hiệp', N'Suoi Hiep Commune', N'suoi_hiep', N'57522', N'56', 4),
    (N'22708', N'Suối Dầu', N'Suoi Dau', N'Xã Suối Dầu', N'Suoi Dau Commune', N'suoi_dau', N'57621', N'56', 4),
    (N'22714', N'Khánh Sơn', N'Khanh Son', N'Xã Khánh Sơn', N'Khanh Son Commune', N'khanh_son', N'57564', N'56', 4),
    (N'22720', N'Tây Khánh Sơn', N'Tay Khanh Son', N'Xã Tây Khánh Sơn', N'Tay Khanh Son Commune', N'tay_khanh_son', N'57565', N'56', 4),
    (N'22732', N'Đông Khánh Sơn', N'Dong Khanh Son', N'Xã Đông Khánh Sơn', N'Dong Khanh Son Commune', N'dong_khanh_son', N'57566', N'56', 4),
    (N'22736', N'Trường Sa', N'Spratly', N'Đặc khu Trường Sa', N'Spratly Special administrative region', N'truong_sa', N'57906', N'56', 5),
    (N'22738', N'Đô Vinh', N'Do Vinh', N'Phường Đô Vinh', N'Do Vinh Ward', N'do_vinh', N'59121', N'56', 3),
    (N'22741', N'Bảo An', N'Bao An', N'Phường Bảo An', N'Bao An Ward', N'bao_an', N'59117', N'56', 3),
    (N'22759', N'Phan Rang', N'Phan Rang', N'Phường Phan Rang', N'Phan Rang Ward', N'phan_rang', N'59122', N'56', 3),
    (N'22780', N'Đông Hải', N'Dong Hai', N'Phường Đông Hải', N'Dong Hai Ward', N'dong_hai', N'59119', N'56', 3),
    (N'22786', N'Bác Ái Tây', N'Bac Ai Tay', N'Xã Bác Ái Tây', N'Bac Ai Tay Commune', N'bac_ai_tay', N'59417', N'56', 4),
    (N'22795', N'Bác Ái', N'Bac Ai', N'Xã Bác Ái', N'Bac Ai Commune', N'bac_ai', N'59415', N'56', 4),
    (N'22801', N'Bác Ái Đông', N'Bac Ai Dong', N'Xã Bác Ái Đông', N'Bac Ai Dong Commune', N'bac_ai_dong', N'59416', N'56', 4),
    (N'22810', N'Ninh Sơn', N'Ninh Son', N'Xã Ninh Sơn', N'Ninh Son Commune', N'ninh_son', N'59514', N'56', 4),
    (N'22813', N'Lâm Sơn', N'Lam Son', N'Xã Lâm Sơn', N'Lam Son Commune', N'lam_son', N'59508', N'56', 4),
    (N'22822', N'Mỹ Sơn', N'My Son', N'Xã Mỹ Sơn', N'My Son Commune', N'my_son', N'59511', N'56', 4),
    (N'22828', N'Anh Dũng', N'Anh Dung', N'Xã Anh Dũng', N'Anh Dung Commune', N'anh_dung', N'59515', N'56', 4),
    (N'22834', N'Ninh Chử', N'Ninh Chu', N'Phường Ninh Chử', N'Ninh Chu Ward', N'ninh_chu', N'59123', N'56', 3),
    (N'22840', N'Công Hải', N'Cong Hai', N'Xã Công Hải', N'Cong Hai Commune', N'cong_hai', N'59307', N'56', 4),
    (N'22846', N'Vĩnh Hải', N'Vinh Hai', N'Xã Vĩnh Hải', N'Vinh Hai Commune', N'vinh_hai', N'59214', N'56', 4),
    (N'22849', N'Thuận Bắc', N'Thuan Bac', N'Xã Thuận Bắc', N'Thuan Bac Commune', N'thuan_bac', N'59312', N'56', 4),
    (N'22852', N'Ninh Hải', N'Ninh Hai', N'Xã Ninh Hải', N'Ninh Hai Commune', N'ninh_hai', N'59215', N'56', 4),
    (N'22861', N'Xuân Hải', N'Xuan Hai', N'Xã Xuân Hải', N'Xuan Hai Commune', N'xuan_hai', N'59210', N'56', 4),
    (N'22870', N'Ninh Phước', N'Ninh Phuoc', N'Xã Ninh Phước', N'Ninh Phuoc Commune', N'ninh_phuoc', N'59615', N'56', 4),
    (N'22873', N'Phước Hậu', N'Phuoc Hau', N'Xã Phước Hậu', N'Phuoc Hau Commune', N'phuoc_hau', N'59609', N'56', 4),
    (N'22888', N'Phước Dinh', N'Phuoc Dinh', N'Xã Phước Dinh', N'Phuoc Dinh Commune', N'phuoc_dinh', N'59713', N'56', 4),
    (N'22891', N'Phước Hữu', N'Phuoc Huu', N'Xã Phước Hữu', N'Phuoc Huu Commune', N'phuoc_huu', N'59613', N'56', 4),
    (N'22897', N'Thuận Nam', N'Thuan Nam', N'Xã Thuận Nam', N'Thuan Nam Commune', N'thuan_nam', N'59714', N'56', 4),
    (N'22900', N'Phước Hà', N'Phuoc Ha', N'Xã Phước Hà', N'Phuoc Ha Commune', N'phuoc_ha', N'59707', N'56', 4),
    (N'22909', N'Cà Ná', N'Ca Na', N'Xã Cà Ná', N'Ca Na Commune', N'ca_na', N'59711', N'56', 4),
    (N'22918', N'Mũi Né', N'Mui Ne', N'Phường Mũi Né', N'Mui Ne Ward', N'mui_ne', N'77118', N'68', 3),
    (N'22924', N'Phú Thuỷ', N'Phu Thuy', N'Phường Phú Thuỷ', N'Phu Thuy Ward', N'phu_thuy', N'77120', N'68', 3),
    (N'22933', N'Hàm Thắng', N'Ham Thang', N'Phường Hàm Thắng', N'Ham Thang Ward', N'ham_thang', N'77420', N'68', 3),
    (N'22945', N'Phan Thiết', N'Phan Thiet', N'Phường Phan Thiết', N'Phan Thiet Ward', N'phan_thiet', N'77124', N'68', 3),
    (N'22954', N'Tiến Thành', N'Tien Thanh', N'Phường Tiến Thành', N'Tien Thanh Ward', N'tien_thanh', N'77123', N'68', 3),
    (N'22960', N'Bình Thuận', N'Binh Thuan', N'Phường Bình Thuận', N'Binh Thuan Ward', N'binh_thuan', N'77125', N'68', 3),
    (N'22963', N'Tuyên Quang', N'Tuyen Quang', N'Xã Tuyên Quang', N'Tuyen Quang Commune', N'tuyen_quang', N'77425', N'68', 4),
    (N'22969', N'Liên Hương', N'Lien Huong', N'Xã Liên Hương', N'Lien Huong Commune', N'lien_huong', N'77206', N'68', 4),
    (N'22972', N'Phan Rí Cửa', N'Phan Ri Cua', N'Xã Phan Rí Cửa', N'Phan Ri Cua Commune', N'phan_ri_cua', N'77216', N'68', 4),
    (N'22978', N'Tuy Phong', N'Tuy Phong', N'Xã Tuy Phong', N'Tuy Phong Commune', N'tuy_phong', N'77218', N'68', 4),
    (N'22981', N'Vĩnh Hảo', N'Vinh Hao', N'Xã Vĩnh Hảo', N'Vinh Hao Commune', N'vinh_hao', N'77209', N'68', 4),
    (N'23005', N'Bắc Bình', N'Bac Binh', N'Xã Bắc Bình', N'Bac Binh Commune', N'bac_binh', N'77324', N'68', 4),
    (N'23008', N'Phan Sơn', N'Phan Son', N'Xã Phan Sơn', N'Phan Son Commune', N'phan_son', N'77312', N'68', 4),
    (N'23020', N'Hải Ninh', N'Hai Ninh', N'Xã Hải Ninh', N'Hai Ninh Commune', N'hai_ninh', N'77314', N'68', 4),
    (N'23023', N'Sông Luỹ', N'Song Luy', N'Xã Sông Luỹ', N'Song Luy Commune', N'song_luy', N'77317', N'68', 4),
    (N'23032', N'Lương Sơn', N'Luong Son', N'Xã Lương Sơn', N'Luong Son Commune', N'luong_son', N'77320', N'68', 4),
    (N'23041', N'Hồng Thái', N'Hong Thai', N'Xã Hồng Thái', N'Hong Thai Commune', N'hong_thai', N'77321', N'68', 4),
    (N'23053', N'Hoà Thắng', N'Hoa Thang', N'Xã Hoà Thắng', N'Hoa Thang Commune', N'hoa_thang', N'77322', N'68', 4),
    (N'23059', N'Hàm Thuận', N'Ham Thuan', N'Xã Hàm Thuận', N'Ham Thuan Commune', N'ham_thuan', N'77423', N'68', 4),
    (N'23065', N'La Dạ', N'La Da', N'Xã La Dạ', N'La Da Commune', N'la_da', N'77413', N'68', 4),
    (N'23074', N'Đông Giang', N'Dong Giang', N'Xã Đông Giang', N'Dong Giang Commune', N'dong_giang', N'77414', N'68', 4),
    (N'23086', N'Hồng Sơn', N'Hong Son', N'Xã Hồng Sơn', N'Hong Son Commune', N'hong_son', N'77407', N'68', 4),
    (N'23089', N'Hàm Thuận Bắc', N'Ham Thuan Bac', N'Xã Hàm Thuận Bắc', N'Ham Thuan Bac Commune', N'ham_thuan_bac', N'77424', N'68', 4),
    (N'23095', N'Hàm Liêm', N'Ham Liem', N'Xã Hàm Liêm', N'Ham Liem Commune', N'ham_liem', N'77417', N'68', 4),
    (N'23110', N'Hàm Thuận Nam', N'Ham Thuan Nam', N'Xã Hàm Thuận Nam', N'Ham Thuan Nam Commune', N'ham_thuan_nam', N'77719', N'68', 4),
    (N'23122', N'Hàm Thạnh', N'Ham Thanh', N'Xã Hàm Thạnh', N'Ham Thanh Commune', N'ham_thanh', N'77714', N'68', 4),
    (N'23128', N'Hàm Kiệm', N'Ham Kiem', N'Xã Hàm Kiệm', N'Ham Kiem Commune', N'ham_kiem', N'77711', N'68', 4),
    (N'23134', N'Tân Lập', N'Tan Lap', N'Xã Tân Lập', N'Tan Lap Commune', N'tan_lap', N'77715', N'68', 4),
    (N'23143', N'Tân Thành', N'Tan Thanh', N'Xã Tân Thành', N'Tan Thanh Commune', N'tan_thanh', N'77718', N'68', 4),
    (N'23149', N'Tánh Linh', N'Tanh Linh', N'Xã Tánh Linh', N'Tanh Linh Commune', N'tanh_linh', N'77520', N'68', 4),
    (N'23152', N'Bắc Ruộng', N'Bac Ruong', N'Xã Bắc Ruộng', N'Bac Ruong Commune', N'bac_ruong', N'77511', N'68', 4),
    (N'23158', N'Nghị Đức', N'Nghi Duc', N'Xã Nghị Đức', N'Nghi Duc Commune', N'nghi_duc', N'77513', N'68', 4),
    (N'23173', N'Đồng Kho', N'Dong Kho', N'Xã Đồng Kho', N'Dong Kho Commune', N'dong_kho', N'77508', N'68', 4),
    (N'23188', N'Suối Kiết', N'Suoi Kiet', N'Xã Suối Kiết', N'Suoi Kiet Commune', N'suoi_kiet', N'77519', N'68', 4),
    (N'23191', N'Đức Linh', N'Duc Linh', N'Xã Đức Linh', N'Duc Linh Commune', N'duc_linh', N'77569', N'68', 4),
    (N'23194', N'Hoài Đức', N'Hoai Duc', N'Xã Hoài Đức', N'Hoai Duc Commune', N'hoai_duc', N'77571', N'68', 4),
    (N'23200', N'Nam Thành', N'Nam Thanh', N'Xã Nam Thành', N'Nam Thanh Commune', N'nam_thanh', N'77570', N'68', 4),
    (N'23227', N'Trà Tân', N'Tra Tan', N'Xã Trà Tân', N'Tra Tan Commune', N'tra_tan', N'77567', N'68', 4),
    (N'23230', N'Tân Minh', N'Tan Minh', N'Xã Tân Minh', N'Tan Minh Commune', N'tan_minh', N'77609', N'68', 4),
    (N'23231', N'Phước Hội', N'Phuoc Hoi', N'Phường Phước Hội', N'Phuoc Hoi Ward', N'phuoc_hoi', N'77656', N'68', 3),
    (N'23235', N'La Gi', N'La Gi', N'Phường La Gi', N'La Gi Ward', N'la_gi', N'77665', N'68', 3),
    (N'23236', N'Hàm Tân', N'Ham Tan', N'Xã Hàm Tân', N'Ham Tan Commune', N'ham_tan', N'77616', N'68', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'23246', N'Tân Hải', N'Tan Hai', N'Xã Tân Hải', N'Tan Hai Commune', N'tan_hai', N'77660', N'68', 4),
    (N'23266', N'Sơn Mỹ', N'Son My', N'Xã Sơn Mỹ', N'Son My Commune', N'son_my', N'77613', N'68', 4),
    (N'23272', N'Phú Quý', N'Phu Quy', N'Đặc khu Phú Quý', N'Phu Quy Special administrative region', N'phu_quy', N'77809', N'68', 5),
    (N'23284', N'Đăk Cấm', N'Dak Cam', N'Phường Đăk Cấm', N'Dak Cam Ward', N'dak_cam', N'60118', N'51', 3),
    (N'23293', N'Kon Tum', N'Kon Tum', N'Phường Kon Tum', N'Kon Tum Ward', N'kon_tum', N'60127', N'51', 3),
    (N'23302', N'Đăk Bla', N'Dak Bla', N'Phường Đăk Bla', N'Dak Bla Ward', N'dak_bla', N'60128', N'51', 3),
    (N'23317', N'Ngọk Bay', N'Ngok Bay', N'Xã Ngọk Bay', N'Ngok Bay Commune', N'ngok_bay', N'60120', N'51', 4),
    (N'23326', N'Ia Chim', N'Ia Chim', N'Xã Ia Chim', N'Ia Chim Commune', N'ia_chim', N'60124', N'51', 4),
    (N'23332', N'Đăk Rơ Wa', N'Dak Ro Wa', N'Xã Đăk Rơ Wa', N'Dak Ro Wa Commune', N'dak_ro_wa', N'60116', N'51', 4),
    (N'23341', N'Đăk Pék', N'Dak Pek', N'Xã Đăk Pék', N'Dak Pek Commune', N'dak_pek', N'60414', N'51', 4),
    (N'23344', N'Đăk Plô', N'Dak Plo', N'Xã Đăk Plô', N'Dak Plo Commune', N'dak_plo', N'60412', N'51', 4),
    (N'23356', N'Xốp', N'Xop', N'Xã Xốp', N'Xop Commune', N'xop', N'60407', N'51', 4),
    (N'23365', N'Ngọc Linh', N'Ngoc Linh', N'Xã Ngọc Linh', N'Ngoc Linh Commune', N'ngoc_linh', N'60408', N'51', 4),
    (N'23368', N'Đăk Long', N'Dak Long', N'Xã Đăk Long', N'Dak Long Commune', N'dak_long', N'60417', N'51', 4),
    (N'23374', N'Đăk Môn', N'Dak Mon', N'Xã Đăk Môn', N'Dak Mon Commune', N'dak_mon', N'60416', N'51', 4),
    (N'23377', N'Bờ Y', N'Bo Y', N'Xã Bờ Y', N'Bo Y Commune', N'bo_y', N'60514', N'51', 4),
    (N'23383', N'Dục Nông', N'Duc Nong', N'Xã Dục Nông', N'Duc Nong Commune', N'duc_nong', N'60515', N'51', 4),
    (N'23392', N'Sa Loong', N'Sa Loong', N'Xã Sa Loong', N'Sa Loong Commune', N'sa_loong', N'60513', N'51', 4),
    (N'23401', N'Đăk Tô', N'Dak To', N'Xã Đăk Tô', N'Dak To Commune', N'dak_to', N'60656', N'51', 4),
    (N'23416', N'Đăk Sao', N'Dak Sao', N'Xã Đăk Sao', N'Dak Sao Commune', N'dak_sao', N'60313', N'51', 4),
    (N'23419', N'Đăk Tờ Kan', N'Dak To Kan', N'Xã Đăk Tờ Kan', N'Dak To Kan Commune', N'dak_to_kan', N'60316', N'51', 4),
    (N'23425', N'Tu Mơ Rông', N'Tu Mo Rong', N'Xã Tu Mơ Rông', N'Tu Mo Rong Commune', N'tu_mo_rong', N'60307', N'51', 4),
    (N'23428', N'Ngọk Tụ', N'Ngok Tu', N'Xã Ngọk Tụ', N'Ngok Tu Commune', N'ngok_tu', N'60661', N'51', 4),
    (N'23430', N'Kon Đào', N'Kon Dao', N'Xã Kon Đào', N'Kon Dao Commune', N'kon_dao', N'60657', N'51', 4),
    (N'23446', N'Măng Ri', N'Mang Ri', N'Xã Măng Ri', N'Mang Ri Commune', N'mang_ri', N'60311', N'51', 4),
    (N'23455', N'Măng Bút', N'Mang But', N'Xã Măng Bút', N'Mang But Commune', N'mang_but', N'60262', N'51', 4),
    (N'23473', N'Măng Đen', N'Mang Den', N'Xã Măng Đen', N'Mang Den Commune', N'mang_den', N'60256', N'51', 4),
    (N'23476', N'Kon Plông', N'Kon Plong', N'Xã Kon Plông', N'Kon Plong Commune', N'kon_plong', N'60265', N'51', 4),
    (N'23479', N'Đăk Rve', N'Dak Rve', N'Xã Đăk Rve', N'Dak Rve Commune', N'dak_rve', N'60206', N'51', 4),
    (N'23485', N'Đăk Kôi', N'Dak Koi', N'Xã Đăk Kôi', N'Dak Koi Commune', N'dak_koi', N'60207', N'51', 4),
    (N'23497', N'Kon Braih', N'Kon Braih', N'Xã Kon Braih', N'Kon Braih Commune', N'kon_braih', N'60213', N'51', 4),
    (N'23500', N'Đăk Hà', N'Dak Ha', N'Xã Đăk Hà', N'Dak Ha Commune', N'dak_ha', N'60606', N'51', 4),
    (N'23504', N'Đăk Pxi', N'Dak Pxi', N'Xã Đăk Pxi', N'Dak Pxi Commune', N'dak_pxi', N'60608', N'51', 4),
    (N'23510', N'Đăk Ui', N'Dak Ui', N'Xã Đăk Ui', N'Dak Ui Commune', N'dak_ui', N'60609', N'51', 4),
    (N'23512', N'Đăk Mar', N'Dak Mar', N'Xã Đăk Mar', N'Dak Mar Commune', N'dak_mar', N'60612', N'51', 4),
    (N'23515', N'Ngọk Réo', N'Ngok Reo', N'Xã Ngọk Réo', N'Ngok Reo Commune', N'ngok_reo', N'60616', N'51', 4),
    (N'23527', N'Sa Thầy', N'Sa Thay', N'Xã Sa Thầy', N'Sa Thay Commune', N'sa_thay', N'60706', N'51', 4),
    (N'23530', N'Rờ Kơi', N'Ro Koi', N'Xã Rờ Kơi', N'Ro Koi Commune', N'ro_koi', N'60710', N'51', 4),
    (N'23534', N'Sa Bình', N'Sa Binh', N'Xã Sa Bình', N'Sa Binh Commune', N'sa_binh', N'60714', N'51', 4),
    (N'23535', N'Ia Đal', N'Ia Dal', N'Xã Ia Đal', N'Ia Dal Commune', N'ia_dal', N'60808', N'51', 4),
    (N'23536', N'Mô Rai', N'Mo Rai', N'Xã Mô Rai', N'Mo Rai Commune', N'mo_rai', N'60711', N'51', 4),
    (N'23538', N'Ia Tơi', N'Ia Toi', N'Xã Ia Tơi', N'Ia Toi Commune', N'ia_toi', N'60806', N'51', 4),
    (N'23548', N'Ya Ly', N'Ya Ly', N'Xã Ya Ly', N'Ya Ly Commune', N'ya_ly', N'60715', N'51', 4),
    (N'23563', N'Diên Hồng', N'Dien Hong', N'Phường Diên Hồng', N'Dien Hong Ward', N'dien_hong', N'61112', N'52', 3),
    (N'23575', N'Pleiku', N'Pleiku', N'Phường Pleiku', N'Pleiku Ward', N'pleiku', N'61129', N'52', 3),
    (N'23584', N'Thống Nhất', N'Thong Nhat', N'Phường Thống Nhất', N'Thong Nhat Ward', N'thong_nhat', N'61110', N'52', 3),
    (N'23586', N'Hội Phú', N'Hoi Phu', N'Phường Hội Phú', N'Hoi Phu Ward', N'hoi_phu', N'61114', N'52', 3),
    (N'23590', N'Biển Hồ', N'Bien Ho', N'Xã Biển Hồ', N'Bien Ho Commune', N'bien_ho', N'61121', N'52', 4),
    (N'23602', N'An Phú', N'An Phu', N'Phường An Phú', N'An Phu Ward', N'an_phu', N'61118', N'52', 3),
    (N'23611', N'Gào', N'Gao', N'Xã Gào', N'Gao Commune', N'gao', N'61126', N'52', 4),
    (N'23614', N'An Bình', N'An Binh', N'Phường An Bình', N'An Binh Ward', N'an_binh', N'62516', N'52', 3),
    (N'23617', N'An Khê', N'An Khe', N'Phường An Khê', N'An Khe Ward', N'an_khe', N'62517', N'52', 3),
    (N'23629', N'Cửu An', N'Cuu An', N'Xã Cửu An', N'Cuu An Commune', N'cuu_an', N'62511', N'52', 4),
    (N'23638', N'Kbang', N'Kbang', N'Xã Kbang', N'Kbang Commune', N'kbang', N'62606', N'52', 4),
    (N'23644', N'Đak Rong', N'Dak Rong', N'Xã Đak Rong', N'Dak Rong Commune', N'dak_rong', N'62610', N'52', 4),
    (N'23647', N'Sơn Lang', N'Son Lang', N'Xã Sơn Lang', N'Son Lang Commune', N'son_lang', N'62609', N'52', 4),
    (N'23650', N'Krong', N'Krong', N'Xã Krong', N'Krong Commune', N'krong', N'62612', N'52', 4),
    (N'23668', N'Tơ Tung', N'To Tung', N'Xã Tơ Tung', N'To Tung Commune', N'to_tung', N'62614', N'52', 4),
    (N'23674', N'Kông Bơ La', N'Kong Bo La', N'Xã Kông Bơ La', N'Kong Bo La Commune', N'kong_bo_la', N'62617', N'52', 4),
    (N'23677', N'Đak Đoa', N'Dak Doa', N'Xã Đak Đoa', N'Dak Doa Commune', N'dak_doa', N'61206', N'52', 4),
    (N'23683', N'Đak Sơmei', N'Dak Somei', N'Xã Đak Sơmei', N'Dak Somei Commune', N'dak_somei', N'61212', N'52', 4),
    (N'23701', N'Kon Gang', N'Kon Gang', N'Xã Kon Gang', N'Kon Gang Commune', N'kon_gang', N'61210', N'52', 4),
    (N'23710', N'Ia Băng', N'Ia Bang', N'Xã Ia Băng', N'Ia Bang Commune', N'ia_bang', N'61222', N'52', 4),
    (N'23714', N'KDang', N'KDang', N'Xã KDang', N'KDang Commune', N'kdang', N'61208', N'52', 4),
    (N'23722', N'Chư Păh', N'Chu Pah', N'Xã Chư Păh', N'Chu Pah Commune', N'chu_pah', N'61321', N'52', 4),
    (N'23728', N'Ia Khươl', N'Ia Khuol', N'Xã Ia Khươl', N'Ia Khuol Commune', N'ia_khuol', N'61312', N'52', 4),
    (N'23734', N'Ia Ly', N'Ia Ly', N'Xã Ia Ly', N'Ia Ly Commune', N'ia_ly', N'61315', N'52', 4),
    (N'23749', N'Ia Phí', N'Ia Phi', N'Xã Ia Phí', N'Ia Phi Commune', N'ia_phi', N'61314', N'52', 4),
    (N'23764', N'Ia Grai', N'Ia Grai', N'Xã Ia Grai', N'Ia Grai Commune', N'ia_grai', N'61419', N'52', 4),
    (N'23767', N'Ia Hrung', N'Ia Hrung', N'Xã Ia Hrung', N'Ia Hrung Commune', N'ia_hrung', N'61407', N'52', 4),
    (N'23776', N'Ia Krái', N'Ia Krai', N'Xã Ia Krái', N'Ia Krai Commune', N'ia_krai', N'61414', N'52', 4),
    (N'23782', N'Ia O', N'Ia O', N'Xã Ia O', N'Ia O Commune', N'ia_o', N'61415', N'52', 4),
    (N'23788', N'Ia Chia', N'Ia Chia', N'Xã Ia Chia', N'Ia Chia Commune', N'ia_chia', N'61416', N'52', 4),
    (N'23794', N'Mang Yang', N'Mang Yang', N'Xã Mang Yang', N'Mang Yang Commune', N'mang_yang', N'62718', N'52', 4),
    (N'23798', N'Ayun', N'Ayun', N'Xã Ayun', N'Ayun Commune', N'ayun', N'62711', N'52', 4),
    (N'23799', N'Hra', N'Hra', N'Xã Hra', N'Hra Commune', N'hra', N'62709', N'52', 4),
    (N'23812', N'Lơ Pang', N'Lo Pang', N'Xã Lơ Pang', N'Lo Pang Commune', N'lo_pang', N'62713', N'52', 4),
    (N'23818', N'Kon Chiêng', N'Kon Chieng', N'Xã Kon Chiêng', N'Kon Chieng Commune', N'kon_chieng', N'62717', N'52', 4),
    (N'23824', N'Kông Chro', N'Kong Chro', N'Xã Kông Chro', N'Kong Chro Commune', N'kong_chro', N'62306', N'52', 4),
    (N'23830', N'Chư Krey', N'Chu Krey', N'Xã Chư Krey', N'Chu Krey Commune', N'chu_krey', N'62311', N'52', 4),
    (N'23833', N'Ya Ma', N'Ya Ma', N'Xã Ya Ma', N'Ya Ma Commune', N'ya_ma', N'62307', N'52', 4),
    (N'23839', N'SRó', N'SRo', N'Xã SRó', N'SRo Commune', N'sro', N'62317', N'52', 4),
    (N'23842', N'Đăk Song', N'Dak Song', N'Xã Đăk Song', N'Dak Song Commune', N'dak_song', N'62318', N'52', 4),
    (N'23851', N'Chơ Long', N'Cho Long', N'Xã Chơ Long', N'Cho Long Commune', N'cho_long', N'62314', N'52', 4),
    (N'23857', N'Đức Cơ', N'Duc Co', N'Xã Đức Cơ', N'Duc Co Commune', N'duc_co', N'61516', N'52', 4),
    (N'23866', N'Ia Krêl', N'Ia Krel', N'Xã Ia Krêl', N'Ia Krel Commune', N'ia_krel', N'61508', N'52', 4),
    (N'23869', N'Ia Dơk', N'Ia Dok', N'Xã Ia Dơk', N'Ia Dok Commune', N'ia_dok', N'61507', N'52', 4),
    (N'23872', N'Ia Dom', N'Ia Dom', N'Xã Ia Dom', N'Ia Dom Commune', N'ia_dom', N'61511', N'52', 4),
    (N'23881', N'Ia Pnôn', N'Ia Pnon', N'Xã Ia Pnôn', N'Ia Pnon Commune', N'ia_pnon', N'61514', N'52', 4),
    (N'23884', N'Ia Nan', N'Ia Nan', N'Xã Ia Nan', N'Ia Nan Commune', N'ia_nan', N'61515', N'52', 4),
    (N'23887', N'Chư Prông', N'Chu Prong', N'Xã Chư Prông', N'Chu Prong Commune', N'chu_prong', N'61606', N'52', 4),
    (N'23896', N'Bàu Cạn', N'Bau Can', N'Xã Bàu Cạn', N'Bau Can Commune', N'bau_can', N'61612', N'52', 4),
    (N'23908', N'Ia Tôr', N'Ia Tor', N'Xã Ia Tôr', N'Ia Tor Commune', N'ia_tor', N'61608', N'52', 4),
    (N'23911', N'Ia Boòng', N'Ia Boong', N'Xã Ia Boòng', N'Ia Boong Commune', N'ia_boong', N'61617', N'52', 4),
    (N'23917', N'Ia Púch', N'Ia Puch', N'Xã Ia Púch', N'Ia Puch Commune', N'ia_puch', N'61623', N'52', 4),
    (N'23926', N'Ia Pia', N'Ia Pia', N'Xã Ia Pia', N'Ia Pia Commune', N'ia_pia', N'61619', N'52', 4),
    (N'23935', N'Ia Lâu', N'Ia Lau', N'Xã Ia Lâu', N'Ia Lau Commune', N'ia_lau', N'61621', N'52', 4),
    (N'23938', N'Ia Mơ', N'Ia Mo', N'Xã Ia Mơ', N'Ia Mo Commune', N'ia_mo', N'61624', N'52', 4),
    (N'23941', N'Chư Sê', N'Chu Se', N'Xã Chư Sê', N'Chu Se Commune', N'chu_se', N'61906', N'52', 4),
    (N'23942', N'Chư Pưh', N'Chu Puh', N'Xã Chư Pưh', N'Chu Puh Commune', N'chu_puh', N'61815', N'52', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'23947', N'Bờ Ngoong', N'Bo Ngoong', N'Xã Bờ Ngoong', N'Bo Ngoong Commune', N'bo_ngoong', N'61909', N'52', 4),
    (N'23954', N'Al Bá', N'Al Ba', N'Xã Al Bá', N'Al Ba Commune', N'al_ba', N'61908', N'52', 4),
    (N'23971', N'Ia Hrú', N'Ia Hru', N'Xã Ia Hrú', N'Ia Hru Commune', N'ia_hru', N'61808', N'52', 4),
    (N'23977', N'Ia Ko', N'Ia Ko', N'Xã Ia Ko', N'Ia Ko Commune', N'ia_ko', N'61915', N'52', 4),
    (N'23986', N'Ia Le', N'Ia Le', N'Xã Ia Le', N'Ia Le Commune', N'ia_le', N'61813', N'52', 4),
    (N'23995', N'Đak Pơ', N'Dak Po', N'Xã Đak Pơ', N'Dak Po Commune', N'dak_po', N'62406', N'52', 4),
    (N'24007', N'Ya Hội', N'Ya Hoi', N'Xã Ya Hội', N'Ya Hoi Commune', N'ya_hoi', N'62410', N'52', 4),
    (N'24013', N'Pờ Tó', N'Po To', N'Xã Pờ Tó', N'Po To Commune', N'po_to', N'62208', N'52', 4),
    (N'24022', N'Ia Pa', N'Ia Pa', N'Xã Ia Pa', N'Ia Pa Commune', N'ia_pa', N'62215', N'52', 4),
    (N'24028', N'Ia Tul', N'Ia Tul', N'Xã Ia Tul', N'Ia Tul Commune', N'ia_tul', N'62212', N'52', 4),
    (N'24043', N'Phú Thiện', N'Phu Thien', N'Xã Phú Thiện', N'Phu Thien Commune', N'phu_thien', N'61706', N'52', 4),
    (N'24044', N'Ayun Pa', N'Ayun Pa', N'Phường Ayun Pa', N'Ayun Pa Ward', N'ayun_pa', N'62014', N'52', 3),
    (N'24049', N'Chư A Thai', N'Chu A Thai', N'Xã Chư A Thai', N'Chu A Thai Commune', N'chu_a_thai', N'61707', N'52', 4),
    (N'24061', N'Ia Hiao', N'Ia Hiao', N'Xã Ia Hiao', N'Ia Hiao Commune', N'ia_hiao', N'61715', N'52', 4),
    (N'24065', N'Ia Rbol', N'Ia Rbol', N'Xã Ia Rbol', N'Ia Rbol Commune', N'ia_rbol', N'62011', N'52', 4),
    (N'24073', N'Ia Sao', N'Ia Sao', N'Xã Ia Sao', N'Ia Sao Commune', N'ia_sao', N'62012', N'52', 4),
    (N'24076', N'Phú Túc', N'Phu Tuc', N'Xã Phú Túc', N'Phu Tuc Commune', N'phu_tuc', N'62106', N'52', 4),
    (N'24100', N'Ia Dreh', N'Ia Dreh', N'Xã Ia Dreh', N'Ia Dreh Commune', N'ia_dreh', N'62118', N'52', 4),
    (N'24109', N'Uar', N'Uar', N'Xã Uar', N'Uar Commune', N'uar', N'62113', N'52', 4),
    (N'24112', N'Ia Rsai', N'Ia Rsai', N'Xã Ia Rsai', N'Ia Rsai Commune', N'ia_rsai', N'62111', N'52', 4),
    (N'24121', N'Tân Lập', N'Tan Lap', N'Phường Tân Lập', N'Tan Lap Ward', N'tan_lap', N'63108', N'66', 3),
    (N'24133', N'Buôn Ma Thuột', N'Buon Ma Thuot', N'Phường Buôn Ma Thuột', N'Buon Ma Thuot Ward', N'buon_ma_thuot', N'63127', N'66', 3),
    (N'24154', N'Thành Nhất', N'Thanh Nhat', N'Phường Thành Nhất', N'Thanh Nhat Ward', N'thanh_nhat', N'63116', N'66', 3),
    (N'24163', N'Tân An', N'Tan An', N'Phường Tân An', N'Tan An Ward', N'tan_an', N'63109', N'66', 3),
    (N'24169', N'Ea Kao', N'Ea Kao', N'Phường Ea Kao', N'Ea Kao Ward', N'ea_kao', N'63123', N'66', 3),
    (N'24175', N'Hoà Phú', N'Hoa Phu', N'Xã Hoà Phú', N'Hoa Phu Commune', N'hoa_phu', N'63121', N'66', 4),
    (N'24181', N'Ea Drăng', N'Ea Drang', N'Xã Ea Drăng', N'Ea Drang Commune', N'ea_drang', N'63606', N'66', 4),
    (N'24184', N'Ea H''Leo', N'Ea H''Leo', N'Xã Ea H''Leo', N'Ea H''Leo Commune', N'ea_hleo', N'63614', N'66', 4),
    (N'24187', N'Ea Hiao', N'Ea Hiao', N'Xã Ea Hiao', N'Ea Hiao Commune', N'ea_hiao', N'63612', N'66', 4),
    (N'24193', N'Ea Wy', N'Ea Wy', N'Xã Ea Wy', N'Ea Wy Commune', N'ea_wy', N'63615', N'66', 4),
    (N'24208', N'Ea Khăl', N'Ea Khal', N'Xã Ea Khăl', N'Ea Khal Commune', N'ea_khal', N'63609', N'66', 4),
    (N'24211', N'Ea Súp', N'Ea Sup', N'Xã Ea Súp', N'Ea Sup Commune', N'ea_sup', N'63706', N'66', 4),
    (N'24214', N'Ia Lốp', N'Ia Lop', N'Xã Ia Lốp', N'Ia Lop Commune', N'ia_lop', N'63711', N'66', 4),
    (N'24217', N'Ea Rốk', N'Ea Rok', N'Xã Ea Rốk', N'Ea Rok Commune', N'ea_rok', N'63709', N'66', 4),
    (N'24221', N'Ia Rvê', N'Ia Rve', N'Xã Ia Rvê', N'Ia Rve Commune', N'ia_rve', N'63713', N'66', 4),
    (N'24229', N'Ea Bung', N'Ea Bung', N'Xã Ea Bung', N'Ea Bung Commune', N'ea_bung', N'63714', N'66', 4),
    (N'24235', N'Buôn Đôn', N'Buon Don', N'Xã Buôn Đôn', N'Buon Don Commune', N'buon_don', N'63812', N'66', 4),
    (N'24241', N'Ea Wer', N'Ea Wer', N'Xã Ea Wer', N'Ea Wer Commune', N'ea_wer', N'63806', N'66', 4),
    (N'24250', N'Ea Nuôl', N'Ea Nuol', N'Xã Ea Nuôl', N'Ea Nuol Commune', N'ea_nuol', N'63808', N'66', 4),
    (N'24259', N'Quảng Phú', N'Quang Phu', N'Xã Quảng Phú', N'Quang Phu Commune', N'quang_phu', N'63906', N'66', 4),
    (N'24265', N'Ea Kiết', N'Ea Kiet', N'Xã Ea Kiết', N'Ea Kiet Commune', N'ea_kiet', N'63916', N'66', 4),
    (N'24277', N'Ea Tul', N'Ea Tul', N'Xã Ea Tul', N'Ea Tul Commune', N'ea_tul', N'63920', N'66', 4),
    (N'24280', N'Cư M''gar', N'Cu M''gar', N'Xã Cư M''gar', N'Cu M''gar Commune', N'cu_mgar', N'63912', N'66', 4),
    (N'24286', N'Ea M''Droh', N'Ea M''Droh', N'Xã Ea M''Droh', N'Ea M''Droh Commune', N'ea_mdroh', N'63915', N'66', 4),
    (N'24301', N'Cuôr Đăng', N'Cuor Dang', N'Xã Cuôr Đăng', N'Cuor Dang Commune', N'cuor_dang', N'63922', N'66', 4),
    (N'24305', N'Buôn Hồ', N'Buon Ho', N'Phường Buôn Hồ', N'Buon Ho Ward', N'buon_ho', N'64018', N'66', 3),
    (N'24310', N'Krông Búk', N'Krong Buk', N'Xã Krông Búk', N'Krong Buk Commune', N'krong_buk', N'63513', N'66', 4),
    (N'24313', N'Cư Pơng', N'Cu Pong', N'Xã Cư Pơng', N'Cu Pong Commune', N'cu_pong', N'63509', N'66', 4),
    (N'24316', N'Pơng Drang', N'Pong Drang', N'Xã Pơng Drang', N'Pong Drang Commune', N'pong_drang', N'63511', N'66', 4),
    (N'24328', N'Ea Drông', N'Ea Drong', N'Xã Ea Drông', N'Ea Drong Commune', N'ea_drong', N'64017', N'66', 4),
    (N'24340', N'Cư Bao', N'Cu Bao', N'Phường Cư Bao', N'Cu Bao Ward', N'cu_bao', N'64014', N'66', 3),
    (N'24343', N'Krông Năng', N'Krong Nang', N'Xã Krông Năng', N'Krong Nang Commune', N'krong_nang', N'63406', N'66', 4),
    (N'24346', N'Dliê Ya', N'Dlie Ya', N'Xã Dliê Ya', N'Dlie Ya Commune', N'dlie_ya', N'63415', N'66', 4),
    (N'24352', N'Tam Giang', N'Tam Giang', N'Xã Tam Giang', N'Tam Giang Commune', N'tam_giang', N'63410', N'66', 4),
    (N'24364', N'Phú Xuân', N'Phu Xuan', N'Xã Phú Xuân', N'Phu Xuan Commune', N'phu_xuan', N'63407', N'66', 4),
    (N'24373', N'Ea Kar', N'Ea Kar', N'Xã Ea Kar', N'Ea Kar Commune', N'ea_kar', N'63306', N'66', 4),
    (N'24376', N'Ea Knốp', N'Ea Knop', N'Xã Ea Knốp', N'Ea Knop Commune', N'ea_knop', N'63313', N'66', 4),
    (N'24400', N'Ea Păl', N'Ea Pal', N'Xã Ea Păl', N'Ea Pal Commune', N'ea_pal', N'63317', N'66', 4),
    (N'24403', N'Ea Ô', N'Ea O', N'Xã Ea Ô', N'Ea O Commune', N'ea_o', N'63316', N'66', 4),
    (N'24406', N'Cư Yang', N'Cu Yang', N'Xã Cư Yang', N'Cu Yang Commune', N'cu_yang', N'63319', N'66', 4),
    (N'24412', N'M''Drắk', N'M''Drak', N'Xã M''Drắk', N'M''Drak Commune', N'mdrak', N'64506', N'66', 4),
    (N'24415', N'Cư Prao', N'Cu Prao', N'Xã Cư Prao', N'Cu Prao Commune', N'cu_prao', N'64518', N'66', 4),
    (N'24433', N'Ea Riêng', N'Ea Rieng', N'Xã Ea Riêng', N'Ea Rieng Commune', N'ea_rieng', N'64508', N'66', 4),
    (N'24436', N'Cư M''ta', N'Cu M''ta', N'Xã Cư M''ta', N'Cu M''ta Commune', N'cu_mta', N'64507', N'66', 4),
    (N'24444', N'Krông Á', N'Krong A', N'Xã Krông Á', N'Krong A Commune', N'krong_a', N'64510', N'66', 4),
    (N'24445', N'Ea Trang', N'Ea Trang', N'Xã Ea Trang', N'Ea Trang Commune', N'ea_trang', N'64512', N'66', 4),
    (N'24448', N'Krông Bông', N'Krong Bong', N'Xã Krông Bông', N'Krong Bong Commune', N'krong_bong', N'64420', N'66', 4),
    (N'24454', N'Dang Kang', N'Dang Kang', N'Xã Dang Kang', N'Dang Kang Commune', N'dang_kang', N'64413', N'66', 4),
    (N'24472', N'Hoà Sơn', N'Hoa Son', N'Xã Hoà Sơn', N'Hoa Son Commune', N'hoa_son', N'64408', N'66', 4),
    (N'24478', N'Cư Pui', N'Cu Pui', N'Xã Cư Pui', N'Cu Pui Commune', N'cu_pui', N'64417', N'66', 4),
    (N'24484', N'Yang Mao', N'Yang Mao', N'Xã Yang Mao', N'Yang Mao Commune', N'yang_mao', N'64419', N'66', 4),
    (N'24490', N'Krông Pắc', N'Krong Pac', N'Xã Krông Pắc', N'Krong Pac Commune', N'krong_pac', N'63222', N'66', 4),
    (N'24496', N'Ea Kly', N'Ea Kly', N'Xã Ea Kly', N'Ea Kly Commune', N'ea_kly', N'63210', N'66', 4),
    (N'24502', N'Ea Phê', N'Ea Phe', N'Xã Ea Phê', N'Ea Phe Commune', N'ea_phe', N'63208', N'66', 4),
    (N'24505', N'Ea Knuếc', N'Ea Knuec', N'Xã Ea Knuếc', N'Ea Knuec Commune', N'ea_knuec', N'63220', N'66', 4),
    (N'24526', N'Tân Tiến', N'Tan Tien', N'Xã Tân Tiến', N'Tan Tien Commune', N'tan_tien', N'63216', N'66', 4),
    (N'24529', N'Vụ Bổn', N'Vu Bon', N'Xã Vụ Bổn', N'Vu Bon Commune', N'vu_bon', N'63212', N'66', 4),
    (N'24538', N'Krông Ana', N'Krong Ana', N'Xã Krông Ana', N'Krong Ana Commune', N'krong_ana', N'64214', N'66', 4),
    (N'24540', N'Ea Ning', N'Ea Ning', N'Xã Ea Ning', N'Ea Ning Commune', N'ea_ning', N'64112', N'66', 4),
    (N'24544', N'Ea Ktur', N'Ea Ktur', N'Xã Ea Ktur', N'Ea Ktur Commune', N'ea_ktur', N'64113', N'66', 4),
    (N'24559', N'Ea Na', N'Ea Na', N'Xã Ea Na', N'Ea Na Commune', N'ea_na', N'64212', N'66', 4),
    (N'24561', N'Dray Bhăng', N'Dray Bhang', N'Xã Dray Bhăng', N'Dray Bhang Commune', N'dray_bhang', N'64106', N'66', 4),
    (N'24568', N'Dur Kmăl', N'Dur Kmal', N'Xã Dur Kmăl', N'Dur Kmal Commune', N'dur_kmal', N'64209', N'66', 4),
    (N'24580', N'Liên Sơn Lắk', N'Lien Son Lak', N'Xã Liên Sơn Lắk', N'Lien Son Lak Commune', N'lien_son_lak', N'64317', N'66', 4),
    (N'24595', N'Đắk Liêng', N'Dak Lieng', N'Xã Đắk Liêng', N'Dak Lieng Commune', N'dak_lieng', N'64307', N'66', 4),
    (N'24598', N'Đắk Phơi', N'Dak Phoi', N'Xã Đắk Phơi', N'Dak Phoi Commune', N'dak_phoi', N'64313', N'66', 4),
    (N'24604', N'Krông Nô', N'Krong No', N'Xã Krông Nô', N'Krong No Commune', N'krong_no', N'64314', N'66', 4),
    (N'24607', N'Nam Ka', N'Nam Ka', N'Xã Nam Ka', N'Nam Ka Commune', N'nam_ka', N'64311', N'66', 4),
    (N'24611', N'Bắc Gia Nghĩa', N'Bac Gia Nghia', N'Phường Bắc Gia Nghĩa', N'Bac Gia Nghia Ward', N'bac_gia_nghia', N'65115', N'68', 3),
    (N'24615', N'Nam Gia Nghĩa', N'Nam Gia Nghia', N'Phường Nam Gia Nghĩa', N'Nam Gia Nghia Ward', N'nam_gia_nghia', N'65116', N'68', 3),
    (N'24616', N'Quảng Sơn', N'Quang Son', N'Xã Quảng Sơn', N'Quang Son Commune', N'quang_son', N'65211', N'68', 4),
    (N'24617', N'Đông Gia Nghĩa', N'Dong Gia Nghia', N'Phường Đông Gia Nghĩa', N'Dong Gia Nghia Ward', N'dong_gia_nghia', N'65114', N'68', 3),
    (N'24620', N'Quảng Hoà', N'Quang Hoa', N'Xã Quảng Hoà', N'Quang Hoa Commune', N'quang_hoa', N'65212', N'68', 4),
    (N'24631', N'Quảng Khê', N'Quang Khe', N'Xã Quảng Khê', N'Quang Khe Commune', N'quang_khe', N'65206', N'68', 4),
    (N'24637', N'Tà Đùng', N'Ta Dung', N'Xã Tà Đùng', N'Ta Dung Commune', N'ta_dung', N'65213', N'68', 4),
    (N'24640', N'Cư Jút', N'Cu Jut', N'Xã Cư Jút', N'Cu Jut Commune', N'cu_jut', N'65414', N'68', 4),
    (N'24646', N'Đắk Wil', N'Dak Wil', N'Xã Đắk Wil', N'Dak Wil Commune', N'dak_wil', N'65413', N'68', 4),
    (N'24649', N'Nam Dong', N'Nam Dong', N'Xã Nam Dong', N'Nam Dong Commune', N'nam_dong', N'65410', N'68', 4),
    (N'24664', N'Đức Lập', N'Duc Lap', N'Xã Đức Lập', N'Duc Lap Commune', N'duc_lap', N'65516', N'68', 4),
    (N'24670', N'Đắk Mil', N'Dak Mil', N'Xã Đắk Mil', N'Dak Mil Commune', N'dak_mil', N'65517', N'68', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'24678', N'Đắk Sắk', N'Dak Sak', N'Xã Đắk Sắk', N'Dak Sak Commune', N'dak_sak', N'65509', N'68', 4),
    (N'24682', N'Thuận An', N'Thuan An', N'Xã Thuận An', N'Thuan An Commune', N'thuan_an', N'65507', N'68', 4),
    (N'24688', N'Krông Nô', N'Krong No', N'Xã Krông Nô', N'Krong No Commune', N'krong_no', N'65318', N'68', 4),
    (N'24697', N'Nam Đà', N'Nam Da', N'Xã Nam Đà', N'Nam Da Commune', N'nam_da', N'65308', N'68', 4),
    (N'24703', N'Nâm Nung', N'Nam Nung', N'Xã Nâm Nung', N'Nam Nung Commune', N'nam_nung', N'65313', N'68', 4),
    (N'24712', N'Quảng Phú', N'Quang Phu', N'Xã Quảng Phú', N'Quang Phu Commune', N'quang_phu', N'65317', N'68', 4),
    (N'24717', N'Đức An', N'Duc An', N'Xã Đức An', N'Duc An Commune', N'duc_an', N'65606', N'68', 4),
    (N'24718', N'Đắk Song', N'Dak Song', N'Xã Đắk Song', N'Dak Song Commune', N'dak_song', N'65615', N'68', 4),
    (N'24722', N'Thuận Hạnh', N'Thuan Hanh', N'Xã Thuận Hạnh', N'Thuan Hanh Commune', N'thuan_hanh', N'65610', N'68', 4),
    (N'24730', N'Trường Xuân', N'Truong Xuan', N'Xã Trường Xuân', N'Truong Xuan Commune', N'truong_xuan', N'65614', N'68', 4),
    (N'24733', N'Kiến Đức', N'Kien Duc', N'Xã Kiến Đức', N'Kien Duc Commune', N'kien_duc', N'65806', N'68', 4),
    (N'24736', N'Quảng Trực', N'Quang Truc', N'Xã Quảng Trực', N'Quang Truc Commune', N'quang_truc', N'65711', N'68', 4),
    (N'24739', N'Tuy Đức', N'Tuy Duc', N'Xã Tuy Đức', N'Tuy Duc Commune', N'tuy_duc', N'65712', N'68', 4),
    (N'24748', N'Quảng Tân', N'Quang Tan', N'Xã Quảng Tân', N'Quang Tan Commune', N'quang_tan', N'65709', N'68', 4),
    (N'24751', N'Nhân Cơ', N'Nhan Co', N'Xã Nhân Cơ', N'Nhan Co Commune', N'nhan_co', N'65810', N'68', 4),
    (N'24760', N'Quảng Tín', N'Quang Tin', N'Xã Quảng Tín', N'Quang Tin Commune', N'quang_tin', N'65807', N'68', 4),
    (N'24778', N'Lâm Viên - Đà Lạt', N'Lam Vien - Da Lat', N'Phường Lâm Viên - Đà Lạt', N'Lam Vien - Da Lat Ward', N'lam_vien_da_lat', N'66124', N'68', 3),
    (N'24781', N'Xuân Hương - Đà Lạt', N'Xuan Huong - Da Lat', N'Phường Xuân Hương - Đà Lạt', N'Xuan Huong - Da Lat Ward', N'xuan_huong_da_lat', N'66122', N'68', 3),
    (N'24787', N'Cam Ly - Đà Lạt', N'Cam Ly - Da Lat', N'Phường Cam Ly - Đà Lạt', N'Cam Ly - Da Lat Ward', N'cam_ly_da_lat', N'66123', N'68', 3),
    (N'24805', N'Xuân Trường - Đà Lạt', N'Xuan Truong - Da Lat', N'Phường Xuân Trường - Đà Lạt', N'Xuan Truong - Da Lat Ward', N'xuan_truong_da_lat', N'66125', N'68', 3),
    (N'24820', N'2 Bảo Lộc', N'2 Bao Loc', N'Phường 2 Bảo Lộc', N'Ward 2 Bao Loc', N'2_bao_loc', N'66468', N'68', 3),
    (N'24823', N'1 Bảo Lộc', N'1 Bao Loc', N'Phường 1 Bảo Lộc', N'Ward 1 Bao Loc', N'1_bao_loc', N'66467', N'68', 3),
    (N'24829', N'B''Lao', N'B''Lao', N'Phường B''Lao', N'B''Lao Ward', N'blao', N'66459', N'68', 3),
    (N'24841', N'3 Bảo Lộc', N'3 Bao Loc', N'Phường 3 Bảo Lộc', N'Ward 3 Bao Loc', N'3_bao_loc', N'66469', N'68', 3),
    (N'24846', N'Lang Biang - Đà Lạt', N'Lang Biang - Da Lat', N'Phường Lang Biang - Đà Lạt', N'Lang Biang - Da Lat Ward', N'lang_biang_da_lat', N'66126', N'68', 3),
    (N'24848', N'Lạc Dương', N'Lac Duong', N'Xã Lạc Dương', N'Lac Duong Commune', N'lac_duong', N'66917', N'68', 4),
    (N'24853', N'Đam Rông 4', N'Dam Rong 4', N'Xã Đam Rông 4', N'Commune Dam Rong 4', N'dam_rong_4', N'66267', N'68', 4),
    (N'24868', N'Nam Ban Lâm Hà', N'Nam Ban Lam Ha', N'Xã Nam Ban Lâm Hà', N'Nam Ban Lam Ha Commune', N'nam_ban_lam_ha', N'66313', N'68', 4),
    (N'24871', N'Đinh Văn Lâm Hà', N'Dinh Van Lam Ha', N'Xã Đinh Văn Lâm Hà', N'Dinh Van Lam Ha Commune', N'dinh_van_lam_ha', N'66322', N'68', 4),
    (N'24875', N'Đam Rông 3', N'Dam Rong 3', N'Xã Đam Rông 3', N'Commune Dam Rong 3', N'dam_rong_3', N'66266', N'68', 4),
    (N'24877', N'Đam Rông 2', N'Dam Rong 2', N'Xã Đam Rông 2', N'Commune Dam Rong 2', N'dam_rong_2', N'66265', N'68', 4),
    (N'24883', N'Nam Hà Lâm Hà', N'Nam Ha Lam Ha', N'Xã Nam Hà Lâm Hà', N'Nam Ha Lam Ha Commune', N'nam_ha_lam_ha', N'66307', N'68', 4),
    (N'24886', N'Đam Rông 1', N'Dam Rong 1', N'Xã Đam Rông 1', N'Commune Dam Rong 1', N'dam_rong_1', N'66264', N'68', 4),
    (N'24895', N'Phú Sơn Lâm Hà', N'Phu Son Lam Ha', N'Xã Phú Sơn Lâm Hà', N'Phu Son Lam Ha Commune', N'phu_son_lam_ha', N'66316', N'68', 4),
    (N'24907', N'Phúc Thọ Lâm Hà', N'Phuc Tho Lam Ha', N'Xã Phúc Thọ Lâm Hà', N'Phuc Tho Lam Ha Commune', N'phuc_tho_lam_ha', N'66317', N'68', 4),
    (N'24916', N'Tân Hà Lâm Hà', N'Tan Ha Lam Ha', N'Xã Tân Hà Lâm Hà', N'Tan Ha Lam Ha Commune', N'tan_ha_lam_ha', N'66311', N'68', 4),
    (N'24931', N'Đơn Dương', N'Don Duong', N'Xã Đơn Dương', N'Don Duong Commune', N'don_duong', N'66916', N'68', 4),
    (N'24934', N'D''Ran', N'D''Ran', N'Xã D''Ran', N'D''Ran Commune', N'dran', N'66915', N'68', 4),
    (N'24943', N'Ka Đô', N'Ka Do', N'Xã Ka Đô', N'Ka Do Commune', N'ka_do', N'66913', N'68', 4),
    (N'24955', N'Quảng Lập', N'Quang Lap', N'Xã Quảng Lập', N'Quang Lap Commune', N'quang_lap', N'66907', N'68', 4),
    (N'24958', N'Đức Trọng', N'Duc Trong', N'Xã Đức Trọng', N'Duc Trong Commune', N'duc_trong', N'66821', N'68', 4),
    (N'24967', N'Hiệp Thạnh', N'Hiep Thanh', N'Xã Hiệp Thạnh', N'Hiep Thanh Commune', N'hiep_thanh', N'66807', N'68', 4),
    (N'24976', N'Tân Hội', N'Tan Hoi', N'Xã Tân Hội', N'Tan Hoi Commune', N'tan_hoi', N'66810', N'68', 4),
    (N'24985', N'Ninh Gia', N'Ninh Gia', N'Xã Ninh Gia', N'Ninh Gia Commune', N'ninh_gia', N'66815', N'68', 4),
    (N'24988', N'Tà Năng', N'Ta Nang', N'Xã Tà Năng', N'Ta Nang Commune', N'ta_nang', N'66819', N'68', 4),
    (N'24991', N'Tà Hine', N'Ta Hine', N'Xã Tà Hine', N'Ta Hine Commune', N'ta_hine', N'66816', N'68', 4),
    (N'25000', N'Di Linh', N'Di Linh', N'Xã Di Linh', N'Di Linh Commune', N'di_linh', N'66706', N'68', 4),
    (N'25007', N'Đinh Trang Thượng', N'Dinh Trang Thuong', N'Xã Đinh Trang Thượng', N'Dinh Trang Thuong Commune', N'dinh_trang_thuong', N'66716', N'68', 4),
    (N'25015', N'Gia Hiệp', N'Gia Hiep', N'Xã Gia Hiệp', N'Gia Hiep Commune', N'gia_hiep', N'66713', N'68', 4),
    (N'25018', N'Bảo Thuận', N'Bao Thuan', N'Xã Bảo Thuận', N'Bao Thuan Commune', N'bao_thuan', N'66711', N'68', 4),
    (N'25036', N'Hoà Ninh', N'Hoa Ninh', N'Xã Hoà Ninh', N'Hoa Ninh Commune', N'hoa_ninh', N'66720', N'68', 4),
    (N'25042', N'Hoà Bắc', N'Hoa Bac', N'Xã Hoà Bắc', N'Hoa Bac Commune', N'hoa_bac', N'66722', N'68', 4),
    (N'25051', N'Sơn Điền', N'Son Dien', N'Xã Sơn Điền', N'Son Dien Commune', N'son_dien', N'66723', N'68', 4),
    (N'25054', N'Bảo Lâm 1', N'Bao Lam 1', N'Xã Bảo Lâm 1', N'Commune Bao Lam 1', N'bao_lam_1', N'66420', N'68', 4),
    (N'25057', N'Bảo Lâm 5', N'Bao Lam 5', N'Xã Bảo Lâm 5', N'Commune Bao Lam 5', N'bao_lam_5', N'66424', N'68', 4),
    (N'25063', N'Bảo Lâm 4', N'Bao Lam 4', N'Xã Bảo Lâm 4', N'Commune Bao Lam 4', N'bao_lam_4', N'66423', N'68', 4),
    (N'25084', N'Bảo Lâm 2', N'Bao Lam 2', N'Xã Bảo Lâm 2', N'Commune Bao Lam 2', N'bao_lam_2', N'66421', N'68', 4),
    (N'25093', N'Bảo Lâm 3', N'Bao Lam 3', N'Xã Bảo Lâm 3', N'Commune Bao Lam 3', N'bao_lam_3', N'66422', N'68', 4),
    (N'25099', N'Đạ Huoai', N'Da Huoai', N'Xã Đạ Huoai', N'Da Huoai Commune', N'da_huoai', N'66666', N'68', 4),
    (N'25105', N'Đạ Huoai 2', N'Da Huoai 2', N'Xã Đạ Huoai 2', N'Commune Da Huoai 2', N'da_huoai_2', N'66667', N'68', 4),
    (N'25114', N'Đạ Huoai 3', N'Da Huoai 3', N'Xã Đạ Huoai 3', N'Commune Da Huoai 3', N'da_huoai_3', N'66662', N'68', 4),
    (N'25126', N'Đạ Tẻh', N'Da Teh', N'Xã Đạ Tẻh', N'Da Teh Commune', N'da_teh', N'66606', N'68', 4),
    (N'25135', N'Đạ Tẻh 3', N'Da Teh 3', N'Xã Đạ Tẻh 3', N'Commune Da Teh 3', N'da_teh_3', N'66618', N'68', 4),
    (N'25138', N'Đạ Tẻh 2', N'Da Teh 2', N'Xã Đạ Tẻh 2', N'Commune Da Teh 2', N'da_teh_2', N'66617', N'68', 4),
    (N'25159', N'Cát Tiên', N'Cat Tien', N'Xã Cát Tiên', N'Cat Tien Commune', N'cat_tien', N'66506', N'68', 4),
    (N'25162', N'Cát Tiên 3', N'Cat Tien 3', N'Xã Cát Tiên 3', N'Commune Cat Tien 3', N'cat_tien_3', N'66518', N'68', 4),
    (N'25180', N'Cát Tiên 2', N'Cat Tien 2', N'Xã Cát Tiên 2', N'Commune Cat Tien 2', N'cat_tien_2', N'66517', N'68', 4),
    (N'25195', N'Bình Phước', N'Binh Phuoc', N'Phường Bình Phước', N'Binh Phuoc Ward', N'binh_phuoc', N'67114', N'75', 3),
    (N'25210', N'Đồng Xoài', N'Dong Xoai', N'Phường Đồng Xoài', N'Dong Xoai Ward', N'dong_xoai', N'67115', N'75', 3),
    (N'25217', N'Phước Long', N'Phuoc Long', N'Phường Phước Long', N'Phuoc Long Ward', N'phuoc_long', N'67716', N'75', 3),
    (N'25220', N'Phước Bình', N'Phuoc Binh', N'Phường Phước Bình', N'Phuoc Binh Ward', N'phuoc_binh', N'67407', N'75', 3),
    (N'25222', N'Bù Gia Mập', N'Bu Gia Map', N'Xã Bù Gia Mập', N'Bu Gia Map Commune', N'bu_gia_map', N'67513', N'75', 4),
    (N'25225', N'Đăk Ơ', N'Dak O', N'Xã Đăk Ơ', N'Dak O Commune', N'dak_o', N'67512', N'75', 4),
    (N'25231', N'Đa Kia', N'Da Kia', N'Xã Đa Kia', N'Da Kia Commune', N'da_kia', N'67509', N'75', 4),
    (N'25246', N'Bình Tân', N'Binh Tan', N'Xã Bình Tân', N'Binh Tan Commune', N'binh_tan', N'67714', N'75', 4),
    (N'25252', N'Phú Riềng', N'Phu Rieng', N'Xã Phú Riềng', N'Phu Rieng Commune', N'phu_rieng', N'67706', N'75', 4),
    (N'25255', N'Long Hà', N'Long Ha', N'Xã Long Hà', N'Long Ha Commune', N'long_ha', N'67711', N'75', 4),
    (N'25261', N'Phú Trung', N'Phu Trung', N'Xã Phú Trung', N'Phu Trung Commune', N'phu_trung', N'67707', N'75', 4),
    (N'25267', N'Phú Nghĩa', N'Phu Nghia', N'Xã Phú Nghĩa', N'Phu Nghia Commune', N'phu_nghia', N'67506', N'75', 4),
    (N'25270', N'Lộc Ninh', N'Loc Ninh', N'Phường Lộc Ninh', N'Loc Ninh Ward', N'loc_ninh', N'67606', N'75', 3),
    (N'25279', N'Lộc Tấn', N'Loc Tan', N'Xã Lộc Tấn', N'Loc Tan Commune', N'loc_tan', N'67612', N'75', 4),
    (N'25280', N'Lộc Thạnh', N'Loc Thanh', N'Xã Lộc Thạnh', N'Loc Thanh Commune', N'loc_thanh', N'67611', N'75', 4),
    (N'25292', N'Lộc Quang', N'Loc Quang', N'Xã Lộc Quang', N'Loc Quang Commune', N'loc_quang', N'67620', N'75', 4),
    (N'25294', N'Lộc Thành', N'Loc Thanh', N'Xã Lộc Thành', N'Loc Thanh Commune', N'loc_thanh', N'67614', N'75', 4),
    (N'25303', N'Lộc Hưng', N'Loc Hung', N'Xã Lộc Hưng', N'Loc Hung Commune', N'loc_hung', N'67616', N'75', 4),
    (N'25308', N'Thiện Hưng', N'Thien Hung', N'Xã Thiện Hưng', N'Thien Hung Commune', N'thien_hung', N'67659', N'75', 4),
    (N'25309', N'Hưng Phước', N'Hung Phuoc', N'Xã Hưng Phước', N'Hung Phuoc Commune', N'hung_phuoc', N'67658', N'75', 4),
    (N'25318', N'Tân Tiến', N'Tan Tien', N'Xã Tân Tiến', N'Tan Tien Commune', N'tan_tien', N'67662', N'75', 4),
    (N'25326', N'Bình Long', N'Binh Long', N'Phường Bình Long', N'Binh Long Ward', N'binh_long', N'67862', N'75', 3),
    (N'25333', N'An Lộc', N'An Loc', N'Phường An Lộc', N'An Loc Ward', N'an_loc', N'67863', N'75', 3),
    (N'25345', N'Tân Hưng', N'Tan Hung', N'Xã Tân Hưng', N'Tan Hung Commune', N'tan_hung', N'67809', N'75', 4),
    (N'25349', N'Minh Đức', N'Minh Duc', N'Xã Minh Đức', N'Minh Duc Commune', N'minh_duc', N'67816', N'75', 4),
    (N'25351', N'Tân Quan', N'Tan Quan', N'Xã Tân Quan', N'Tan Quan Commune', N'tan_quan', N'67807', N'75', 4),
    (N'25357', N'Tân Khai', N'Tan Khai', N'Phường Tân Khai', N'Tan Khai Ward', N'tan_khai', N'67806', N'75', 3),
    (N'25363', N'Đồng Phú', N'Dong Phu', N'Phường Đồng Phú', N'Dong Phu Ward', N'dong_phu', N'67217', N'75', 3),
    (N'25378', N'Tân Lợi', N'Tan Loi', N'Xã Tân Lợi', N'Tan Loi Commune', N'tan_loi', N'67210', N'75', 4),
    (N'25387', N'Thuận Lợi', N'Thuan Loi', N'Xã Thuận Lợi', N'Thuan Loi Commune', N'thuan_loi', N'67216', N'75', 4),
    (N'25390', N'Đồng Tâm', N'Dong Tam', N'Xã Đồng Tâm', N'Dong Tam Commune', N'dong_tam', N'67213', N'75', 4),
    (N'25396', N'Bù Đăng', N'Bu Dang', N'Xã Bù Đăng', N'Bu Dang Commune', N'bu_dang', N'67322', N'75', 4),
    (N'25399', N'Đak Nhau', N'Dak Nhau', N'Xã Đak Nhau', N'Dak Nhau Commune', N'dak_nhau', N'67310', N'75', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'25402', N'Thọ Sơn', N'Tho Son', N'Xã Thọ Sơn', N'Tho Son Commune', N'tho_son', N'67308', N'75', 4),
    (N'25405', N'Bom Bo', N'Bom Bo', N'Xã Bom Bo', N'Bom Bo Commune', N'bom_bo', N'67312', N'75', 4),
    (N'25417', N'Nghĩa Trung', N'Nghia Trung', N'Xã Nghĩa Trung', N'Nghia Trung Commune', N'nghia_trung', N'67317', N'75', 4),
    (N'25420', N'Phước Sơn', N'Phuoc Son', N'Xã Phước Sơn', N'Phuoc Son Commune', N'phuoc_son', N'67320', N'75', 4),
    (N'25432', N'Chơn Thành', N'Chon Thanh', N'Phường Chơn Thành', N'Chon Thanh Ward', N'chon_thanh', N'67915', N'75', 3),
    (N'25441', N'Minh Hưng', N'Minh Hung', N'Phường Minh Hưng', N'Minh Hung Ward', N'minh_hung', N'67912', N'75', 3),
    (N'25450', N'Nha Bích', N'Nha Bich', N'Xã Nha Bích', N'Nha Bich Commune', N'nha_bich', N'67908', N'75', 4),
    (N'25459', N'Tân Ninh', N'Tan Ninh', N'Phường Tân Ninh', N'Tan Ninh Ward', N'tan_ninh', N'80116', N'80', 3),
    (N'25480', N'Bình Minh', N'Binh Minh', N'Phường Bình Minh', N'Binh Minh Ward', N'binh_minh', N'80115', N'80', 3),
    (N'25486', N'Tân Biên', N'Tan Bien', N'Xã Tân Biên', N'Tan Bien Commune', N'tan_bien', N'80406', N'80', 4),
    (N'25489', N'Tân Lập', N'Tan Lap', N'Xã Tân Lập', N'Tan Lap Commune', N'tan_lap', N'80409', N'80', 4),
    (N'25498', N'Thạnh Bình', N'Thanh Binh', N'Xã Thạnh Bình', N'Thanh Binh Commune', N'thanh_binh', N'80407', N'80', 4),
    (N'25510', N'Trà Vong', N'Tra Vong', N'Xã Trà Vong', N'Tra Vong Commune', N'tra_vong', N'80415', N'80', 4),
    (N'25516', N'Tân Châu', N'Tan Chau', N'Xã Tân Châu', N'Tan Chau Commune', N'tan_chau', N'80306', N'80', 4),
    (N'25522', N'Tân Đông', N'Tan Dong', N'Xã Tân Đông', N'Tan Dong Commune', N'tan_dong', N'80311', N'80', 4),
    (N'25525', N'Tân Hội', N'Tan Hoi', N'Xã Tân Hội', N'Tan Hoi Commune', N'tan_hoi', N'80313', N'80', 4),
    (N'25531', N'Tân Hoà', N'Tan Hoa', N'Xã Tân Hoà', N'Tan Hoa Commune', N'tan_hoa', N'80309', N'80', 4),
    (N'25534', N'Tân Thành', N'Tan Thanh', N'Xã Tân Thành', N'Tan Thanh Commune', N'tan_thanh', N'80308', N'80', 4),
    (N'25549', N'Tân Phú', N'Tan Phu', N'Xã Tân Phú', N'Tan Phu Commune', N'tan_phu', N'80316', N'80', 4),
    (N'25552', N'Dương Minh Châu', N'Duong Minh Chau', N'Xã Dương Minh Châu', N'Duong Minh Chau Commune', N'duong_minh_chau', N'80206', N'80', 4),
    (N'25567', N'Ninh Thạnh', N'Ninh Thanh', N'Phường Ninh Thạnh', N'Ninh Thanh Ward', N'ninh_thanh', N'80111', N'80', 3),
    (N'25573', N'Cầu Khởi', N'Cau Khoi', N'Xã Cầu Khởi', N'Cau Khoi Commune', N'cau_khoi', N'80210', N'80', 4),
    (N'25579', N'Lộc Ninh', N'Loc Ninh', N'Xã Lộc Ninh', N'Loc Ninh Commune', N'loc_ninh', N'80212', N'80', 4),
    (N'25585', N'Châu Thành', N'Chau Thanh', N'Xã Châu Thành', N'Chau Thanh Commune', N'chau_thanh', N'80506', N'80', 4),
    (N'25588', N'Hảo Đước', N'Hao Duoc', N'Xã Hảo Đước', N'Hao Duoc Commune', N'hao_duoc', N'80509', N'80', 4),
    (N'25591', N'Phước Vinh', N'Phuoc Vinh', N'Xã Phước Vinh', N'Phuoc Vinh Commune', N'phuoc_vinh', N'80511', N'80', 4),
    (N'25606', N'Hoà Hội', N'Hoa Hoi', N'Xã Hoà Hội', N'Hoa Hoi Commune', N'hoa_hoi', N'80514', N'80', 4),
    (N'25621', N'Ninh Điền', N'Ninh Dien', N'Xã Ninh Điền', N'Ninh Dien Commune', N'ninh_dien', N'80517', N'80', 4),
    (N'25630', N'Long Hoa', N'Long Hoa', N'Phường Long Hoa', N'Long Hoa Ward', N'long_hoa', N'80606', N'80', 3),
    (N'25633', N'Thanh Điền', N'Thanh Dien', N'Phường Thanh Điền', N'Thanh Dien Ward', N'thanh_dien', N'80615', N'80', 3),
    (N'25645', N'Hoà Thành', N'Hoa Thanh', N'Phường Hoà Thành', N'Hoa Thanh Ward', N'hoa_thanh', N'80614', N'80', 3),
    (N'25654', N'Gò Dầu', N'Go Dau', N'Phường Gò Dầu', N'Go Dau Ward', N'go_dau', N'80706', N'80', 3),
    (N'25657', N'Thạnh Đức', N'Thanh Duc', N'Xã Thạnh Đức', N'Thanh Duc Commune', N'thanh_duc', N'80712', N'80', 4),
    (N'25663', N'Phước Thạnh', N'Phuoc Thanh', N'Xã Phước Thạnh', N'Phuoc Thanh Commune', N'phuoc_thanh', N'80708', N'80', 4),
    (N'25666', N'Truông Mít', N'Truong Mit', N'Xã Truông Mít', N'Truong Mit Commune', N'truong_mit', N'80211', N'80', 4),
    (N'25672', N'Gia Lộc', N'Gia Loc', N'Phường Gia Lộc', N'Gia Loc Ward', N'gia_loc', N'80907', N'80', 3),
    (N'25681', N'Bến Cầu', N'Ben Cau', N'Xã Bến Cầu', N'Ben Cau Commune', N'ben_cau', N'80806', N'80', 4),
    (N'25684', N'Long Chữ', N'Long Chu', N'Xã Long Chữ', N'Long Chu Commune', N'long_chu', N'80808', N'80', 4),
    (N'25702', N'Long Thuận', N'Long Thuan', N'Xã Long Thuận', N'Long Thuan Commune', N'long_thuan', N'80812', N'80', 4),
    (N'25708', N'Trảng Bàng', N'Trang Bang', N'Phường Trảng Bàng', N'Trang Bang Ward', N'trang_bang', N'80906', N'80', 3),
    (N'25711', N'Hưng Thuận', N'Hung Thuan', N'Xã Hưng Thuận', N'Hung Thuan Commune', N'hung_thuan', N'80909', N'80', 4),
    (N'25729', N'Phước Chỉ', N'Phuoc Chi', N'Xã Phước Chỉ', N'Phuoc Chi Commune', N'phuoc_chi', N'80914', N'80', 4),
    (N'25732', N'An Tịnh', N'An Tinh', N'Phường An Tịnh', N'An Tinh Ward', N'an_tinh', N'80916', N'80', 3),
    (N'25747', N'Thủ Dầu Một', N'Thu Dau Mot', N'Phường Thủ Dầu Một', N'Thu Dau Mot Ward', N'thu_dau_mot', N'75123', N'79', 3),
    (N'25750', N'Phú Lợi', N'Phu Loi', N'Phường Phú Lợi', N'Phu Loi Ward', N'phu_loi', N'75110', N'79', 3),
    (N'25760', N'Bình Dương', N'Binh Duong', N'Phường Bình Dương', N'Binh Duong Ward', N'binh_duong', N'75121', N'79', 3),
    (N'25768', N'Phú An', N'Phu An', N'Phường Phú An', N'Phu An Ward', N'phu_an', N'75124', N'79', 3),
    (N'25771', N'Chánh Hiệp', N'Chanh Hiep', N'Phường Chánh Hiệp', N'Chanh Hiep Ward', N'chanh_hiep', N'75122', N'79', 3),
    (N'25777', N'Dầu Tiếng', N'Dau Tieng', N'Xã Dầu Tiếng', N'Dau Tieng Commune', N'dau_tieng', N'75806', N'79', 4),
    (N'25780', N'Minh Thạnh', N'Minh Thanh', N'Xã Minh Thạnh', N'Minh Thanh Commune', N'minh_thanh', N'75815', N'79', 4),
    (N'25792', N'Long Hoà', N'Long Hoa', N'Xã Long Hoà', N'Long Hoa Commune', N'long_hoa', N'75812', N'79', 4),
    (N'25807', N'Thanh An', N'Thanh An', N'Xã Thanh An', N'Thanh An Commune', N'thanh_an', N'75807', N'79', 4),
    (N'25813', N'Bến Cát', N'Ben Cat', N'Phường Bến Cát', N'Ben Cat Ward', N'ben_cat', N'75915', N'79', 3),
    (N'25819', N'Trừ Văn Thố', N'Tru Van Tho', N'Xã Trừ Văn Thố', N'Tru Van Tho Commune', N'tru_van_tho', N'75707', N'79', 4),
    (N'25822', N'Bàu Bàng', N'Bau Bang', N'Xã Bàu Bàng', N'Bau Bang Commune', N'bau_bang', N'75713', N'79', 4),
    (N'25837', N'Chánh Phú Hoà', N'Chanh Phu Hoa', N'Phường Chánh Phú Hoà', N'Chanh Phu Hoa Ward', N'chanh_phu_hoa', N'75913', N'79', 3),
    (N'25840', N'Long Nguyên', N'Long Nguyen', N'Phường Long Nguyên', N'Long Nguyen Ward', N'long_nguyen', N'75709', N'79', 3),
    (N'25843', N'Tây Nam', N'Tay Nam', N'Phường Tây Nam', N'Tay Nam Ward', N'tay_nam', N'75914', N'79', 3),
    (N'25846', N'Thới Hoà', N'Thoi Hoa', N'Phường Thới Hoà', N'Thoi Hoa Ward', N'thoi_hoa', N'75911', N'79', 3),
    (N'25849', N'Hoà Lợi', N'Hoa Loi', N'Phường Hoà Lợi', N'Hoa Loi Ward', N'hoa_loi', N'75912', N'79', 3),
    (N'25858', N'Phú Giáo', N'Phu Giao', N'Xã Phú Giáo', N'Phu Giao Commune', N'phu_giao', N'75618', N'79', 4),
    (N'25864', N'Phước Thành', N'Phuoc Thanh', N'Xã Phước Thành', N'Phuoc Thanh Commune', N'phuoc_thanh', N'75617', N'79', 4),
    (N'25867', N'An Long', N'An Long', N'Xã An Long', N'An Long Commune', N'an_long', N'75610', N'79', 4),
    (N'25882', N'Phước Hoà', N'Phuoc Hoa', N'Xã Phước Hoà', N'Phuoc Hoa Commune', N'phuoc_hoa', N'75614', N'79', 4),
    (N'25888', N'Tân Uyên', N'Tan Uyen', N'Phường Tân Uyên', N'Tan Uyen Ward', N'tan_uyen', N'75419', N'79', 3),
    (N'25891', N'Tân Khánh', N'Tan Khanh', N'Phường Tân Khánh', N'Tan Khanh Ward', N'tan_khanh', N'75420', N'79', 3),
    (N'25906', N'Bắc Tân Uyên', N'Bac Tan Uyen', N'Xã Bắc Tân Uyên', N'Bac Tan Uyen Commune', N'bac_tan_uyen', N'75516', N'79', 4),
    (N'25909', N'Thường Tân', N'Thuong Tan', N'Xã Thường Tân', N'Thuong Tan Commune', N'thuong_tan', N'75515', N'79', 4),
    (N'25912', N'Vĩnh Tân', N'Vinh Tan', N'Phường Vĩnh Tân', N'Vinh Tan Ward', N'vinh_tan', N'75409', N'79', 3),
    (N'25915', N'Bình Cơ', N'Binh Co', N'Phường Bình Cơ', N'Binh Co Ward', N'binh_co', N'75418', N'79', 3),
    (N'25920', N'Tân Hiệp', N'Tan Hiep', N'Phường Tân Hiệp', N'Tan Hiep Ward', N'tan_hiep', N'75408', N'79', 3),
    (N'25942', N'Dĩ An', N'Di An', N'Phường Dĩ An', N'Di An Ward', N'di_an', N'75306', N'79', 3),
    (N'25945', N'Tân Đông Hiệp', N'Tan Dong Hiep', N'Phường Tân Đông Hiệp', N'Tan Dong Hiep Ward', N'tan_dong_hiep', N'75311', N'79', 3),
    (N'25951', N'Đông Hoà', N'Dong Hoa', N'Phường Đông Hoà', N'Dong Hoa Ward', N'dong_hoa', N'75308', N'79', 3),
    (N'25966', N'Lái Thiêu', N'Lai Thieu', N'Phường Lái Thiêu', N'Lai Thieu Ward', N'lai_thieu', N'75206', N'79', 3),
    (N'25969', N'Thuận Giao', N'Thuan Giao', N'Phường Thuận Giao', N'Thuan Giao Ward', N'thuan_giao', N'75211', N'79', 3),
    (N'25975', N'An Phú', N'An Phu', N'Phường An Phú', N'An Phu Ward', N'an_phu', N'75209', N'79', 3),
    (N'25978', N'Thuận An', N'Thuan An', N'Phường Thuận An', N'Thuan An Ward', N'thuan_an', N'75216', N'79', 3),
    (N'25987', N'Bình Hoà', N'Binh Hoa', N'Phường Bình Hoà', N'Binh Hoa Ward', N'binh_hoa', N'75208', N'79', 3),
    (N'25993', N'Trảng Dài', N'Trang Dai', N'Phường Trảng Dài', N'Trang Dai Ward', N'trang_dai', N'76116', N'75', 3),
    (N'26005', N'Hố Nai', N'Ho Nai', N'Phường Hố Nai', N'Ho Nai Ward', N'ho_nai', N'76138', N'75', 3),
    (N'26017', N'Tam Hiệp', N'Tam Hiep', N'Phường Tam Hiệp', N'Tam Hiep Ward', N'tam_hiep', N'76109', N'75', 3),
    (N'26020', N'Long Bình', N'Long Binh', N'Phường Long Bình', N'Long Binh Ward', N'long_binh', N'76134', N'75', 3),
    (N'26041', N'Trấn Biên', N'Tran Bien', N'Phường Trấn Biên', N'Tran Bien Ward', N'tran_bien', N'76137', N'75', 3),
    (N'26068', N'Biên Hoà', N'Bien Hoa', N'Phường Biên Hoà', N'Bien Hoa Ward', N'bien_hoa', N'76136', N'75', 3),
    (N'26080', N'Long Khánh', N'Long Khanh', N'Phường Long Khánh', N'Long Khanh Ward', N'long_khanh', N'76471', N'75', 3),
    (N'26089', N'Bình Lộc', N'Binh Loc', N'Phường Bình Lộc', N'Binh Loc Ward', N'binh_loc', N'76461', N'75', 3),
    (N'26098', N'Bảo Vinh', N'Bao Vinh', N'Phường Bảo Vinh', N'Bao Vinh Ward', N'bao_vinh', N'76459', N'75', 3),
    (N'26104', N'Xuân Lập', N'Xuan Lap', N'Phường Xuân Lập', N'Xuan Lap Ward', N'xuan_lap', N'76468', N'75', 3),
    (N'26113', N'Hàng Gòn', N'Hang Gon', N'Phường Hàng Gòn', N'Hang Gon Ward', N'hang_gon', N'76470', N'75', 3),
    (N'26116', N'Tân Phú', N'Tan Phu', N'Phường Tân Phú', N'Tan Phu Ward', N'tan_phu', N'76806', N'75', 3),
    (N'26119', N'Đak Lua', N'Dak Lua', N'Xã Đak Lua', N'Dak Lua Commune', N'dak_lua', N'76814', N'75', 4),
    (N'26122', N'Nam Cát Tiên', N'Nam Cat Tien', N'Xã Nam Cát Tiên', N'Nam Cat Tien Commune', N'nam_cat_tien', N'76813', N'75', 4),
    (N'26134', N'Tà Lài', N'Ta Lai', N'Xã Tà Lài', N'Ta Lai Commune', N'ta_lai', N'76817', N'75', 4),
    (N'26158', N'Phú Lâm', N'Phu Lam', N'Xã Phú Lâm', N'Phu Lam Commune', N'phu_lam', N'76821', N'75', 4),
    (N'26170', N'Trị An', N'Tri An', N'Phường Trị An', N'Tri An Ward', N'tri_an', N'76910', N'75', 3),
    (N'26173', N'Phú Lý', N'Phu Ly', N'Xã Phú Lý', N'Phu Ly Commune', N'phu_ly', N'76908', N'75', 4),
    (N'26179', N'Tân An', N'Tan An', N'Xã Tân An', N'Tan An Commune', N'tan_an', N'76911', N'75', 4),
    (N'26188', N'Tân Triều', N'Tan Trieu', N'Phường Tân Triều', N'Tan Trieu Ward', N'tan_trieu', N'76139', N'75', 3),
    (N'26206', N'Định Quán', N'Dinh Quan', N'Xã Định Quán', N'Dinh Quan Commune', N'dinh_quan', N'76706', N'75', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'26209', N'Thanh Sơn', N'Thanh Son', N'Xã Thanh Sơn', N'Thanh Son Commune', N'thanh_son', N'76711', N'75', 4),
    (N'26215', N'Phú Vinh', N'Phu Vinh', N'Xã Phú Vinh', N'Phu Vinh Commune', N'phu_vinh', N'76709', N'75', 4),
    (N'26221', N'Phú Hoà', N'Phu Hoa', N'Xã Phú Hoà', N'Phu Hoa Commune', N'phu_hoa', N'76707', N'75', 4),
    (N'26227', N'La Ngà', N'La Nga', N'Xã La Ngà', N'La Nga Commune', N'la_nga', N'76714', N'75', 4),
    (N'26248', N'Trảng Bom', N'Trang Bom', N'Phường Trảng Bom', N'Trang Bom Ward', N'trang_bom', N'76306', N'75', 3),
    (N'26254', N'Bàu Hàm', N'Bau Ham', N'Xã Bàu Hàm', N'Bau Ham Commune', N'bau_ham', N'76309', N'75', 4),
    (N'26278', N'Bình Minh', N'Binh Minh', N'Xã Bình Minh', N'Binh Minh Commune', N'binh_minh', N'76315', N'75', 4),
    (N'26281', N'Hưng Thịnh', N'Hung Thinh', N'Xã Hưng Thịnh', N'Hung Thinh Commune', N'hung_thinh', N'76322', N'75', 4),
    (N'26296', N'An Viễn', N'An Vien', N'Xã An Viễn', N'An Vien Commune', N'an_vien', N'76320', N'75', 4),
    (N'26299', N'Thống Nhất', N'Thong Nhat', N'Xã Thống Nhất', N'Thong Nhat Commune', N'thong_nhat', N'76323', N'75', 4),
    (N'26311', N'Gia Kiệm', N'Gia Kiem', N'Xã Gia Kiệm', N'Gia Kiem Commune', N'gia_kiem', N'76412', N'75', 4),
    (N'26326', N'Dầu Giây', N'Dau Giay', N'Phường Dầu Giây', N'Dau Giay Ward', N'dau_giay', N'76406', N'75', 3),
    (N'26332', N'Xuân Quế', N'Xuan Que', N'Xã Xuân Quế', N'Xuan Que Commune', N'xuan_que', N'76507', N'75', 4),
    (N'26341', N'Cẩm Mỹ', N'Cam My', N'Xã Cẩm Mỹ', N'Cam My Commune', N'cam_my', N'76519', N'75', 4),
    (N'26347', N'Xuân Đường', N'Xuan Duong', N'Xã Xuân Đường', N'Xuan Duong Commune', N'xuan_duong', N'76516', N'75', 4),
    (N'26359', N'Xuân Đông', N'Xuan Dong', N'Xã Xuân Đông', N'Xuan Dong Commune', N'xuan_dong', N'76513', N'75', 4),
    (N'26362', N'Sông Ray', N'Song Ray', N'Xã Sông Ray', N'Song Ray Commune', N'song_ray', N'76509', N'75', 4),
    (N'26368', N'Long Thành', N'Long Thanh', N'Phường Long Thành', N'Long Thanh Ward', N'long_thanh', N'76206', N'75', 3),
    (N'26374', N'Tam Phước', N'Tam Phuoc', N'Phường Tam Phước', N'Tam Phuoc Ward', N'tam_phuoc', N'76133', N'75', 3),
    (N'26377', N'Phước Tân', N'Phuoc Tan', N'Phường Phước Tân', N'Phuoc Tan Ward', N'phuoc_tan', N'76132', N'75', 3),
    (N'26380', N'Long Hưng', N'Long Hung', N'Phường Long Hưng', N'Long Hung Ward', N'long_hung', N'76131', N'75', 3),
    (N'26383', N'An Phước', N'An Phuoc', N'Xã An Phước', N'An Phuoc Commune', N'an_phuoc', N'76210', N'75', 4),
    (N'26389', N'Bình An', N'Binh An', N'Xã Bình An', N'Binh An Commune', N'binh_an', N'76208', N'75', 4),
    (N'26413', N'Long Phước', N'Long Phuoc', N'Xã Long Phước', N'Long Phuoc Commune', N'long_phuoc', N'76213', N'75', 4),
    (N'26422', N'Phước Thái', N'Phuoc Thai', N'Xã Phước Thái', N'Phuoc Thai Commune', N'phuoc_thai', N'76214', N'75', 4),
    (N'26425', N'Xuân Lộc', N'Xuan Loc', N'Phường Xuân Lộc', N'Xuan Loc Ward', N'xuan_loc', N'76621', N'75', 3),
    (N'26428', N'Xuân Bắc', N'Xuan Bac', N'Xã Xuân Bắc', N'Xuan Bac Commune', N'xuan_bac', N'76610', N'75', 4),
    (N'26434', N'Xuân Thành', N'Xuan Thanh', N'Xã Xuân Thành', N'Xuan Thanh Commune', N'xuan_thanh', N'76608', N'75', 4),
    (N'26446', N'Xuân Hoà', N'Xuan Hoa', N'Xã Xuân Hoà', N'Xuan Hoa Commune', N'xuan_hoa', N'76619', N'75', 4),
    (N'26458', N'Xuân Phú', N'Xuan Phu', N'Xã Xuân Phú', N'Xuan Phu Commune', N'xuan_phu', N'76615', N'75', 4),
    (N'26461', N'Xuân Định', N'Xuan Dinh', N'Xã Xuân Định', N'Xuan Dinh Commune', N'xuan_dinh', N'76614', N'75', 4),
    (N'26485', N'Nhơn Trạch', N'Nhon Trach', N'Phường Nhơn Trạch', N'Nhon Trach Ward', N'nhon_trach', N'76268', N'75', 3),
    (N'26491', N'Đại Phước', N'Dai Phuoc', N'Xã Đại Phước', N'Dai Phuoc Commune', N'dai_phuoc', N'76259', N'75', 4),
    (N'26503', N'Phước An', N'Phuoc An', N'Xã Phước An', N'Phuoc An Commune', N'phuoc_an', N'76267', N'75', 4),
    (N'26506', N'Vũng Tàu', N'Vung Tau', N'Phường Vũng Tàu', N'Vung Tau Ward', N'vung_tau', N'78223', N'79', 3),
    (N'26526', N'Tam Thắng', N'Tam Thang', N'Phường Tam Thắng', N'Tam Thang Ward', N'tam_thang', N'78224', N'79', 3),
    (N'26536', N'Rạch Dừa', N'Rach Dua', N'Phường Rạch Dừa', N'Rach Dua Ward', N'rach_dua', N'78219', N'79', 3),
    (N'26542', N'Phước Thắng', N'Phuoc Thang', N'Phường Phước Thắng', N'Phuoc Thang Ward', N'phuoc_thang', N'78225', N'79', 3),
    (N'26545', N'Long Sơn', N'Long Son', N'Xã Long Sơn', N'Long Son Commune', N'long_son', N'78222', N'79', 4),
    (N'26560', N'Bà Rịa', N'Ba Ria', N'Phường Bà Rịa', N'Ba Ria Ward', N'ba_ria', N'78117', N'79', 3),
    (N'26566', N'Long Hương', N'Long Huong', N'Phường Long Hương', N'Long Huong Ward', N'long_huong', N'78116', N'79', 3),
    (N'26572', N'Tam Long', N'Tam Long', N'Phường Tam Long', N'Tam Long Ward', N'tam_long', N'78118', N'79', 3),
    (N'26575', N'Ngãi Giao', N'Ngai Giao', N'Xã Ngãi Giao', N'Ngai Giao Commune', N'ngai_giao', N'78606', N'79', 4),
    (N'26584', N'Xuân Sơn', N'Xuan Son', N'Xã Xuân Sơn', N'Xuan Son Commune', N'xuan_son', N'78619', N'79', 4),
    (N'26590', N'Bình Giã', N'Binh Gia', N'Xã Bình Giã', N'Binh Gia Commune', N'binh_gia', N'78607', N'79', 4),
    (N'26596', N'Châu Đức', N'Chau Duc', N'Xã Châu Đức', N'Chau Duc Commune', N'chau_duc', N'78622', N'79', 4),
    (N'26608', N'Kim Long', N'Kim Long', N'Xã Kim Long', N'Kim Long Commune', N'kim_long', N'78611', N'79', 4),
    (N'26617', N'Nghĩa Thành', N'Nghia Thanh', N'Xã Nghĩa Thành', N'Nghia Thanh Commune', N'nghia_thanh', N'78617', N'79', 4),
    (N'26620', N'Hồ Tràm', N'Ho Tram', N'Xã Hồ Tràm', N'Ho Tram Commune', N'ho_tram', N'78519', N'79', 4),
    (N'26632', N'Xuyên Mộc', N'Xuyen Moc', N'Xã Xuyên Mộc', N'Xuyen Moc Commune', N'xuyen_moc', N'78518', N'79', 4),
    (N'26638', N'Bàu Lâm', N'Bau Lam', N'Xã Bàu Lâm', N'Bau Lam Commune', N'bau_lam', N'78514', N'79', 4),
    (N'26641', N'Hoà Hội', N'Hoa Hoi', N'Xã Hoà Hội', N'Hoa Hoi Commune', N'hoa_hoi', N'78511', N'79', 4),
    (N'26647', N'Hoà Hiệp', N'Hoa Hiep', N'Xã Hoà Hiệp', N'Hoa Hiep Commune', N'hoa_hiep', N'78512', N'79', 4),
    (N'26656', N'Bình Châu', N'Binh Chau', N'Xã Bình Châu', N'Binh Chau Commune', N'binh_chau', N'78510', N'79', 4),
    (N'26659', N'Long Điền', N'Long Dien', N'Xã Long Điền', N'Long Dien Commune', N'long_dien', N'78406', N'79', 4),
    (N'26662', N'Long Hải', N'Long Hai', N'Xã Long Hải', N'Long Hai Commune', N'long_hai', N'78412', N'79', 4),
    (N'26680', N'Đất Đỏ', N'Dat Do', N'Xã Đất Đỏ', N'Dat Do Commune', N'dat_do', N'78306', N'79', 4),
    (N'26686', N'Phước Hải', N'Phuoc Hai', N'Xã Phước Hải', N'Phuoc Hai Commune', N'phuoc_hai', N'78313', N'79', 4),
    (N'26704', N'Phú Mỹ', N'Phu My', N'Phường Phú Mỹ', N'Phu My Ward', N'phu_my', N'78706', N'79', 3),
    (N'26710', N'Tân Hải', N'Tan Hai', N'Phường Tân Hải', N'Tan Hai Ward', N'tan_hai', N'78714', N'79', 3),
    (N'26713', N'Tân Phước', N'Tan Phuoc', N'Phường Tân Phước', N'Tan Phuoc Ward', N'tan_phuoc', N'78711', N'79', 3),
    (N'26725', N'Tân Thành', N'Tan Thanh', N'Phường Tân Thành', N'Tan Thanh Ward', N'tan_thanh', N'78716', N'79', 3),
    (N'26728', N'Châu Pha', N'Chau Pha', N'Xã Châu Pha', N'Chau Pha Commune', N'chau_pha', N'78712', N'79', 4),
    (N'26732', N'Côn Đảo', N'Con Dao', N'Đặc khu Côn Đảo', N'Con Dao Special administrative region', N'con_dao', N'78807', N'79', 5),
    (N'26737', N'Tân Định', N'Tan Dinh', N'Phường Tân Định', N'Tan Dinh Ward', N'tan_dinh', N'71008', N'79', 3),
    (N'26740', N'Sài Gòn', N'Sai Gon', N'Phường Sài Gòn', N'Sai Gon Ward', N'sai_gon', N'71016', N'79', 3),
    (N'26743', N'Bến Thành', N'Ben Thanh', N'Phường Bến Thành', N'Ben Thanh Ward', N'ben_thanh', N'71009', N'79', 3),
    (N'26758', N'Cầu Ông Lãnh', N'Cau Ong Lanh', N'Phường Cầu Ông Lãnh', N'Cau Ong Lanh Ward', N'cau_ong_lanh', N'71011', N'79', 3),
    (N'26767', N'An Phú Đông', N'An Phu Dong', N'Phường An Phú Đông', N'An Phu Dong Ward', N'an_phu_dong', N'71516', N'79', 3),
    (N'26773', N'Thới An', N'Thoi An', N'Phường Thới An', N'Thoi An Ward', N'thoi_an', N'71513', N'79', 3),
    (N'26782', N'Tân Thới Hiệp', N'Tan Thoi Hiep', N'Phường Tân Thới Hiệp', N'Tan Thoi Hiep Ward', N'tan_thoi_hiep', N'71511', N'79', 3),
    (N'26785', N'Trung Mỹ Tây', N'Trung My Tay', N'Phường Trung Mỹ Tây', N'Trung My Tay Ward', N'trung_my_tay', N'71507', N'79', 3),
    (N'26791', N'Đông Hưng Thuận', N'Dong Hung Thuan', N'Phường Đông Hưng Thuận', N'Dong Hung Thuan Ward', N'dong_hung_thuan', N'71508', N'79', 3),
    (N'26800', N'Linh Xuân', N'Linh Xuan', N'Phường Linh Xuân', N'Linh Xuan Ward', N'linh_xuan', N'71309', N'79', 3),
    (N'26803', N'Tam Bình', N'Tam Binh', N'Phường Tam Bình', N'Tam Binh Ward', N'tam_binh', N'71312', N'79', 3),
    (N'26809', N'Hiệp Bình', N'Hiep Binh', N'Phường Hiệp Bình', N'Hiep Binh Ward', N'hiep_binh', N'71318', N'79', 3),
    (N'26824', N'Thủ Đức', N'Thu Duc', N'Phường Thủ Đức', N'Thu Duc Ward', N'thu_duc', N'71319', N'79', 3),
    (N'26833', N'Long Bình', N'Long Binh', N'Phường Long Bình', N'Long Binh Ward', N'long_binh', N'71217', N'79', 3),
    (N'26842', N'Tăng Nhơn Phú', N'Tang Nhon Phu', N'Phường Tăng Nhơn Phú', N'Tang Nhon Phu Ward', N'tang_nhon_phu', N'71320', N'79', 3),
    (N'26848', N'Phước Long', N'Phuoc Long', N'Phường Phước Long', N'Phuoc Long Ward', N'phuoc_long', N'71321', N'79', 3),
    (N'26857', N'Long Phước', N'Long Phuoc', N'Phường Long Phước', N'Long Phuoc Ward', N'long_phuoc', N'71214', N'79', 3),
    (N'26860', N'Long Trường', N'Long Truong', N'Phường Long Trường', N'Long Truong Ward', N'long_truong', N'71213', N'79', 3),
    (N'26876', N'An Nhơn', N'An Nhon', N'Phường An Nhơn', N'An Nhon Ward', N'an_nhon', N'71424', N'79', 3),
    (N'26878', N'An Hội Đông', N'An Hoi Dong', N'Phường An Hội Đông', N'An Hoi Dong Ward', N'an_hoi_dong', N'71425', N'79', 3),
    (N'26882', N'An Hội Tây', N'An Hoi Tay', N'Phường An Hội Tây', N'An Hoi Tay Ward', N'an_hoi_tay', N'71427', N'79', 3),
    (N'26884', N'Gò Vấp', N'Go Vap', N'Phường Gò Vấp', N'Go Vap Ward', N'go_vap', N'71422', N'79', 3),
    (N'26890', N'Hạnh Thông', N'Hanh Thong', N'Phường Hạnh Thông', N'Hanh Thong Ward', N'hanh_thong', N'71423', N'79', 3),
    (N'26898', N'Thông Tây Hội', N'Thong Tay Hoi', N'Phường Thông Tây Hội', N'Thong Tay Hoi Ward', N'thong_tay_hoi', N'71426', N'79', 3),
    (N'26905', N'Bình Lợi Trung', N'Binh Loi Trung', N'Phường Bình Lợi Trung', N'Binh Loi Trung Ward', N'binh_loi_trung', N'72329', N'79', 3),
    (N'26911', N'Bình Quới', N'Binh Quoi', N'Phường Bình Quới', N'Binh Quoi Ward', N'binh_quoi', N'72328', N'79', 3),
    (N'26929', N'Bình Thạnh', N'Binh Thanh', N'Phường Bình Thạnh', N'Binh Thanh Ward', N'binh_thanh', N'72326', N'79', 3),
    (N'26944', N'Gia Định', N'Gia Dinh', N'Phường Gia Định', N'Gia Dinh Ward', N'gia_dinh', N'72330', N'79', 3),
    (N'26956', N'Thạnh Mỹ Tây', N'Thanh My Tay', N'Phường Thạnh Mỹ Tây', N'Thanh My Tay Ward', N'thanh_my_tay', N'72331', N'79', 3),
    (N'26968', N'Tân Sơn Nhất', N'Tan Son Nhat', N'Phường Tân Sơn Nhất', N'Tan Son Nhat Ward', N'tan_son_nhat', N'72121', N'79', 3),
    (N'26977', N'Tân Sơn Hoà', N'Tan Son Hoa', N'Phường Tân Sơn Hoà', N'Tan Son Hoa Ward', N'tan_son_hoa', N'72122', N'79', 3),
    (N'26983', N'Bảy Hiền', N'Bay Hien', N'Phường Bảy Hiền', N'Bay Hien Ward', N'bay_hien', N'72124', N'79', 3),
    (N'26995', N'Tân Hoà', N'Tan Hoa', N'Phường Tân Hoà', N'Tan Hoa Ward', N'tan_hoa', N'72125', N'79', 3),
    (N'27004', N'Tân Bình', N'Tan Binh', N'Phường Tân Bình', N'Tan Binh Ward', N'tan_binh', N'72123', N'79', 3),
    (N'27007', N'Tân Sơn', N'Tan Son', N'Phường Tân Sơn', N'Tan Son Ward', N'tan_son', N'72126', N'79', 3),
    (N'27013', N'Tây Thạnh', N'Tay Thanh', N'Phường Tây Thạnh', N'Tay Thanh Ward', N'tay_thanh', N'72009', N'79', 3)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'27019', N'Tân Sơn Nhì', N'Tan Son Nhi', N'Phường Tân Sơn Nhì', N'Tan Son Nhi Ward', N'tan_son_nhi', N'72008', N'79', 3),
    (N'27022', N'Phú Thọ Hoà', N'Phu Tho Hoa', N'Phường Phú Thọ Hoà', N'Phu Tho Hoa Ward', N'phu_tho_hoa', N'72012', N'79', 3),
    (N'27028', N'Phú Thạnh', N'Phu Thanh', N'Phường Phú Thạnh', N'Phu Thanh Ward', N'phu_thanh', N'72013', N'79', 3),
    (N'27031', N'Tân Phú', N'Tan Phu', N'Phường Tân Phú', N'Tan Phu Ward', N'tan_phu', N'72017', N'79', 3),
    (N'27043', N'Đức Nhuận', N'Duc Nhuan', N'Phường Đức Nhuận', N'Duc Nhuan Ward', N'duc_nhuan', N'72223', N'79', 3),
    (N'27058', N'Cầu Kiệu', N'Cau Kieu', N'Phường Cầu Kiệu', N'Cau Kieu Ward', N'cau_kieu', N'72222', N'79', 3),
    (N'27073', N'Phú Nhuận', N'Phu Nhuan', N'Phường Phú Nhuận', N'Phu Nhuan Ward', N'phu_nhuan', N'72221', N'79', 3),
    (N'27094', N'An Khánh', N'An Khanh', N'Phường An Khánh', N'An Khanh Ward', N'an_khanh', N'71108', N'79', 3),
    (N'27097', N'Bình Trưng', N'Binh Trung', N'Phường Bình Trưng', N'Binh Trung Ward', N'binh_trung', N'71322', N'79', 3),
    (N'27112', N'Cát Lái', N'Cat Lai', N'Phường Cát Lái', N'Cat Lai Ward', N'cat_lai', N'71115', N'79', 3),
    (N'27139', N'Xuân Hoà', N'Xuan Hoa', N'Phường Xuân Hoà', N'Xuan Hoa Ward', N'xuan_hoa', N'72421', N'79', 3),
    (N'27142', N'Nhiêu Lộc', N'Nhieu Loc', N'Phường Nhiêu Lộc', N'Nhieu Loc Ward', N'nhieu_loc', N'72422', N'79', 3),
    (N'27154', N'Bàn Cờ', N'Ban Co', N'Phường Bàn Cờ', N'Ban Co Ward', N'ban_co', N'72420', N'79', 3),
    (N'27163', N'Hoà Hưng', N'Hoa Hung', N'Phường Hoà Hưng', N'Hoa Hung Ward', N'hoa_hung', N'72523', N'79', 3),
    (N'27169', N'Diên Hồng', N'Dien Hong', N'Phường Diên Hồng', N'Dien Hong Ward', N'dien_hong', N'72521', N'79', 3),
    (N'27190', N'Vườn Lài', N'Vuon Lai', N'Phường Vườn Lài', N'Vuon Lai Ward', N'vuon_lai', N'72522', N'79', 3),
    (N'27211', N'Hoà Bình', N'Hoa Binh', N'Phường Hoà Bình', N'Hoa Binh Ward', N'hoa_binh', N'72623', N'79', 3),
    (N'27226', N'Phú Thọ', N'Phu Tho', N'Phường Phú Thọ', N'Phu Tho Ward', N'phu_tho', N'72625', N'79', 3),
    (N'27232', N'Bình Thới', N'Binh Thoi', N'Phường Bình Thới', N'Binh Thoi Ward', N'binh_thoi', N'72622', N'79', 3),
    (N'27238', N'Minh Phụng', N'Minh Phung', N'Phường Minh Phụng', N'Minh Phung Ward', N'minh_phung', N'72624', N'79', 3),
    (N'27259', N'Xóm Chiếu', N'Xom Chieu', N'Phường Xóm Chiếu', N'Xom Chieu Ward', N'xom_chieu', N'72823', N'79', 3),
    (N'27265', N'Khánh Hội', N'Khanh Hoi', N'Phường Khánh Hội', N'Khanh Hoi Ward', N'khanh_hoi', N'72822', N'79', 3),
    (N'27286', N'Vĩnh Hội', N'Vinh Hoi', N'Phường Vĩnh Hội', N'Vinh Hoi Ward', N'vinh_hoi', N'72821', N'79', 3),
    (N'27301', N'Chợ Quán', N'Cho Quan', N'Phường Chợ Quán', N'Cho Quan Ward', N'cho_quan', N'72722', N'79', 3),
    (N'27316', N'An Đông', N'An Dong', N'Phường An Đông', N'An Dong Ward', N'an_dong', N'72721', N'79', 3),
    (N'27343', N'Chợ Lớn', N'Cho Lon', N'Phường Chợ Lớn', N'Cho Lon Ward', N'cho_lon', N'72723', N'79', 3),
    (N'27349', N'Phú Lâm', N'Phu Lam', N'Phường Phú Lâm', N'Phu Lam Ward', N'phu_lam', N'73123', N'79', 3),
    (N'27364', N'Bình Phú', N'Binh Phu', N'Phường Bình Phú', N'Binh Phu Ward', N'binh_phu', N'73122', N'79', 3),
    (N'27367', N'Bình Tây', N'Binh Tay', N'Phường Bình Tây', N'Binh Tay Ward', N'binh_tay', N'73121', N'79', 3),
    (N'27373', N'Bình Tiên', N'Binh Tien', N'Phường Bình Tiên', N'Binh Tien Ward', N'binh_tien', N'73120', N'79', 3),
    (N'27418', N'Chánh Hưng', N'Chanh Hung', N'Phường Chánh Hưng', N'Chanh Hung Ward', N'chanh_hung', N'73023', N'79', 3),
    (N'27424', N'Bình Đông', N'Binh Dong', N'Phường Bình Đông', N'Binh Dong Ward', N'binh_dong', N'73024', N'79', 3),
    (N'27427', N'Phú Định', N'Phu Dinh', N'Phường Phú Định', N'Phu Dinh Ward', N'phu_dinh', N'73022', N'79', 3),
    (N'27439', N'Bình Hưng Hoà', N'Binh Hung Hoa', N'Phường Bình Hưng Hoà', N'Binh Hung Hoa Ward', N'binh_hung_hoa', N'71913', N'79', 3),
    (N'27442', N'Bình Tân', N'Binh Tan', N'Phường Bình Tân', N'Binh Tan Ward', N'binh_tan', N'71916', N'79', 3),
    (N'27448', N'Bình Trị Đông', N'Binh Tri Dong', N'Phường Bình Trị Đông', N'Binh Tri Dong Ward', N'binh_tri_dong', N'71910', N'79', 3),
    (N'27457', N'Tân Tạo', N'Tan Tao', N'Phường Tân Tạo', N'Tan Tao Ward', N'tan_tao', N'71915', N'79', 3),
    (N'27460', N'An Lạc', N'An Lac', N'Phường An Lạc', N'An Lac Ward', N'an_lac', N'71906', N'79', 3),
    (N'27475', N'Tân Hưng', N'Tan Hung', N'Phường Tân Hưng', N'Tan Hung Ward', N'tan_hung', N'72912', N'79', 3),
    (N'27478', N'Tân Thuận', N'Tan Thuan', N'Phường Tân Thuận', N'Tan Thuan Ward', N'tan_thuan', N'72917', N'79', 3),
    (N'27484', N'Phú Thuận', N'Phu Thuan', N'Phường Phú Thuận', N'Phu Thuan Ward', N'phu_thuan', N'72907', N'79', 3),
    (N'27487', N'Tân Mỹ', N'Tan My', N'Phường Tân Mỹ', N'Tan My Ward', N'tan_my', N'72916', N'79', 3),
    (N'27496', N'Tân An Hội', N'Tan An Hoi', N'Xã Tân An Hội', N'Tan An Hoi Commune', N'tan_an_hoi', N'71607', N'79', 4),
    (N'27508', N'An Nhơn Tây', N'An Nhon Tay', N'Xã An Nhơn Tây', N'An Nhon Tay Commune', N'an_nhon_tay', N'71619', N'79', 4),
    (N'27511', N'Nhuận Đức', N'Nhuan Duc', N'Xã Nhuận Đức', N'Nhuan Duc Commune', N'nhuan_duc', N'71618', N'79', 4),
    (N'27526', N'Thái Mỹ', N'Thai My', N'Xã Thái Mỹ', N'Thai My Commune', N'thai_my', N'71625', N'79', 4),
    (N'27541', N'Phú Hoà Đông', N'Phu Hoa Dong', N'Xã Phú Hoà Đông', N'Phu Hoa Dong Commune', N'phu_hoa_dong', N'71616', N'79', 4),
    (N'27544', N'Bình Mỹ', N'Binh My', N'Xã Bình Mỹ', N'Binh My Commune', N'binh_my', N'71611', N'79', 4),
    (N'27553', N'Củ Chi', N'Cu Chi', N'Xã Củ Chi', N'Cu Chi Commune', N'cu_chi', N'71627', N'79', 4),
    (N'27559', N'Hóc Môn', N'Hoc Mon', N'Xã Hóc Môn', N'Hoc Mon Commune', N'hoc_mon', N'71706', N'79', 4),
    (N'27568', N'Đông Thạnh', N'Dong Thanh', N'Xã Đông Thạnh', N'Dong Thanh Commune', N'dong_thanh', N'71708', N'79', 4),
    (N'27577', N'Xuân Thới Sơn', N'Xuan Thoi Son', N'Xã Xuân Thới Sơn', N'Xuan Thoi Son Commune', N'xuan_thoi_son', N'71712', N'79', 4),
    (N'27592', N'Bà Điểm', N'Ba Diem', N'Xã Bà Điểm', N'Ba Diem Commune', N'ba_diem', N'71714', N'79', 4),
    (N'27595', N'Tân Nhựt', N'Tan Nhut', N'Xã Tân Nhựt', N'Tan Nhut Commune', N'tan_nhut', N'71816', N'79', 4),
    (N'27601', N'Vĩnh Lộc', N'Vinh Loc', N'Xã Vĩnh Lộc', N'Vinh Loc Commune', N'vinh_loc', N'71823', N'79', 4),
    (N'27604', N'Tân Vĩnh Lộc', N'Tan Vinh Loc', N'Xã Tân Vĩnh Lộc', N'Tan Vinh Loc Commune', N'tan_vinh_loc', N'71822', N'79', 4),
    (N'27610', N'Bình Lợi', N'Binh Loi', N'Xã Bình Lợi', N'Binh Loi Commune', N'binh_loi', N'71818', N'79', 4),
    (N'27619', N'Bình Hưng', N'Binh Hung', N'Xã Bình Hưng', N'Binh Hung Commune', N'binh_hung', N'71813', N'79', 4),
    (N'27628', N'Hưng Long', N'Hung Long', N'Xã Hưng Long', N'Hung Long Commune', N'hung_long', N'71809', N'79', 4),
    (N'27637', N'Bình Chánh', N'Binh Chanh', N'Xã Bình Chánh', N'Binh Chanh Commune', N'binh_chanh', N'71814', N'79', 4),
    (N'27655', N'Nhà Bè', N'Nha Be', N'Xã Nhà Bè', N'Nha Be Commune', N'nha_be', N'73206', N'79', 4),
    (N'27658', N'Hiệp Phước', N'Hiep Phuoc', N'Xã Hiệp Phước', N'Hiep Phuoc Commune', N'hiep_phuoc', N'73212', N'79', 4),
    (N'27664', N'Cần Giờ', N'Can Gio', N'Xã Cần Giờ', N'Can Gio Commune', N'can_gio', N'72018', N'79', 4),
    (N'27667', N'Bình Khánh', N'Binh Khanh', N'Xã Bình Khánh', N'Binh Khanh Commune', N'binh_khanh', N'73310', N'79', 4),
    (N'27673', N'An Thới Đông', N'An Thoi Dong', N'Xã An Thới Đông', N'An Thoi Dong Commune', N'an_thoi_dong', N'73311', N'79', 4),
    (N'27676', N'Thạnh An', N'Thanh An', N'Xã Thạnh An', N'Thanh An Commune', N'thanh_an', N'73308', N'79', 4),
    (N'27694', N'Long An', N'Long An', N'Phường Long An', N'Long An Ward', N'long_an', N'82120', N'80', 3),
    (N'27712', N'Tân An', N'Tan An', N'Phường Tân An', N'Tan An Ward', N'tan_an', N'82121', N'80', 3),
    (N'27715', N'Khánh Hậu', N'Khanh Hau', N'Phường Khánh Hậu', N'Khanh Hau Ward', N'khanh_hau', N'82113', N'80', 3),
    (N'27721', N'Tân Hưng', N'Tan Hung', N'Xã Tân Hưng', N'Tan Hung Commune', N'tan_hung', N'83306', N'80', 4),
    (N'27727', N'Hưng Điền', N'Hung Dien', N'Xã Hưng Điền', N'Hung Dien Commune', N'hung_dien', N'83311', N'80', 4),
    (N'27736', N'Vĩnh Thạnh', N'Vinh Thanh', N'Xã Vĩnh Thạnh', N'Vinh Thanh Commune', N'vinh_thanh', N'83318', N'80', 4),
    (N'27748', N'Vĩnh Châu', N'Vinh Chau', N'Xã Vĩnh Châu', N'Vinh Chau Commune', N'vinh_chau', N'83319', N'80', 4),
    (N'27757', N'Vĩnh Hưng', N'Vinh Hung', N'Xã Vĩnh Hưng', N'Vinh Hung Commune', N'vinh_hung', N'83206', N'80', 4),
    (N'27763', N'Khánh Hưng', N'Khanh Hung', N'Xã Khánh Hưng', N'Khanh Hung Commune', N'khanh_hung', N'83210', N'80', 4),
    (N'27775', N'Tuyên Bình', N'Tuyen Binh', N'Xã Tuyên Bình', N'Tuyen Binh Commune', N'tuyen_binh', N'83215', N'80', 4),
    (N'27787', N'Kiến Tường', N'Kien Tuong', N'Phường Kiến Tường', N'Kien Tuong Ward', N'kien_tuong', N'83014', N'80', 3),
    (N'27793', N'Bình Hiệp', N'Binh Hiep', N'Xã Bình Hiệp', N'Binh Hiep Commune', N'binh_hiep', N'83009', N'80', 4),
    (N'27811', N'Bình Hoà', N'Binh Hoa', N'Xã Bình Hoà', N'Binh Hoa Commune', N'binh_hoa', N'83113', N'80', 4),
    (N'27817', N'Tuyên Thạnh', N'Tuyen Thanh', N'Xã Tuyên Thạnh', N'Tuyen Thanh Commune', N'tuyen_thanh', N'83012', N'80', 4),
    (N'27823', N'Mộc Hoá', N'Moc Hoa', N'Xã Mộc Hoá', N'Moc Hoa Commune', N'moc_hoa', N'83114', N'80', 4),
    (N'27826', N'Tân Thạnh', N'Tan Thanh', N'Xã Tân Thạnh', N'Tan Thanh Commune', N'tan_thanh', N'83406', N'80', 4),
    (N'27838', N'Nhơn Hoà Lập', N'Nhon Hoa Lap', N'Xã Nhơn Hoà Lập', N'Nhon Hoa Lap Commune', N'nhon_hoa_lap', N'83410', N'80', 4),
    (N'27841', N'Hậu Thạnh', N'Hau Thanh', N'Xã Hậu Thạnh', N'Hau Thanh Commune', N'hau_thanh', N'83419', N'80', 4),
    (N'27856', N'Nhơn Ninh', N'Nhon Ninh', N'Xã Nhơn Ninh', N'Nhon Ninh Commune', N'nhon_ninh', N'83416', N'80', 4),
    (N'27865', N'Thạnh Hoá', N'Thanh Hoa', N'Xã Thạnh Hoá', N'Thanh Hoa Commune', N'thanh_hoa', N'82906', N'80', 4),
    (N'27868', N'Bình Thành', N'Binh Thanh', N'Xã Bình Thành', N'Binh Thanh Commune', N'binh_thanh', N'82917', N'80', 4),
    (N'27877', N'Thạnh Phước', N'Thanh Phuoc', N'Xã Thạnh Phước', N'Thanh Phuoc Commune', N'thanh_phuoc', N'82911', N'80', 4),
    (N'27889', N'Tân Tây', N'Tan Tay', N'Xã Tân Tây', N'Tan Tay Commune', N'tan_tay', N'82915', N'80', 4),
    (N'27898', N'Đông Thành', N'Dong Thanh', N'Xã Đông Thành', N'Dong Thanh Commune', N'dong_thanh', N'82806', N'80', 4),
    (N'27907', N'Mỹ Quý', N'My Quy', N'Xã Mỹ Quý', N'My Quy Commune', N'my_quy', N'82817', N'80', 4),
    (N'27925', N'Đức Huệ', N'Duc Hue', N'Xã Đức Huệ', N'Duc Hue Commune', N'duc_hue', N'82818', N'80', 4),
    (N'27931', N'Hậu Nghĩa', N'Hau Nghia', N'Xã Hậu Nghĩa', N'Hau Nghia Commune', N'hau_nghia', N'82706', N'80', 4),
    (N'27937', N'Đức Hoà', N'Duc Hoa', N'Xã Đức Hoà', N'Duc Hoa Commune', N'duc_hoa', N'82722', N'80', 4),
    (N'27943', N'An Ninh', N'An Ninh', N'Xã An Ninh', N'An Ninh Commune', N'an_ninh', N'82726', N'80', 4),
    (N'27952', N'Hiệp Hoà', N'Hiep Hoa', N'Xã Hiệp Hoà', N'Hiep Hoa Commune', N'hiep_hoa', N'82713', N'80', 4),
    (N'27964', N'Đức Lập', N'Duc Lap', N'Xã Đức Lập', N'Duc Lap Commune', N'duc_lap', N'82728', N'80', 4),
    (N'27976', N'Mỹ Hạnh', N'My Hanh', N'Xã Mỹ Hạnh', N'My Hanh Commune', N'my_hanh', N'82729', N'80', 4),
    (N'27979', N'Hoà Khánh', N'Hoa Khanh', N'Xã Hoà Khánh', N'Hoa Khanh Commune', N'hoa_khanh', N'82727', N'80', 4),
    (N'27991', N'Bến Lức', N'Ben Luc', N'Xã Bến Lức', N'Ben Luc Commune', N'ben_luc', N'82606', N'80', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'27994', N'Thạnh Lợi', N'Thanh Loi', N'Xã Thạnh Lợi', N'Thanh Loi Commune', N'thanh_loi', N'82612', N'80', 4),
    (N'28003', N'Lương Hoà', N'Luong Hoa', N'Xã Lương Hoà', N'Luong Hoa Commune', N'luong_hoa', N'82614', N'80', 4),
    (N'28015', N'Bình Đức', N'Binh Duc', N'Xã Bình Đức', N'Binh Duc Commune', N'binh_duc', N'82615', N'80', 4),
    (N'28018', N'Mỹ Yên', N'My Yen', N'Xã Mỹ Yên', N'My Yen Commune', N'my_yen', N'82607', N'80', 4),
    (N'28036', N'Thủ Thừa', N'Thu Thua', N'Xã Thủ Thừa', N'Thu Thua Commune', N'thu_thua', N'83506', N'80', 4),
    (N'28051', N'Mỹ Thạnh', N'My Thanh', N'Xã Mỹ Thạnh', N'My Thanh Commune', N'my_thanh', N'83513', N'80', 4),
    (N'28066', N'Mỹ An', N'My An', N'Xã Mỹ An', N'My An Commune', N'my_an', N'83514', N'80', 4),
    (N'28072', N'Tân Long', N'Tan Long', N'Xã Tân Long', N'Tan Long Commune', N'tan_long', N'83508', N'80', 4),
    (N'28075', N'Tân Trụ', N'Tan Tru', N'Xã Tân Trụ', N'Tan Tru Commune', N'tan_tru', N'82306', N'80', 4),
    (N'28087', N'Nhựt Tảo', N'Nhut Tao', N'Xã Nhựt Tảo', N'Nhut Tao Commune', N'nhut_tao', N'82318', N'80', 4),
    (N'28093', N'Vàm Cỏ', N'Vam Co', N'Xã Vàm Cỏ', N'Vam Co Commune', N'vam_co', N'82317', N'80', 4),
    (N'28108', N'Cần Đước', N'Can Duoc', N'Xã Cần Đước', N'Can Duoc Commune', N'can_duoc', N'82406', N'80', 4),
    (N'28114', N'Rạch Kiến', N'Rach Kien', N'Xã Rạch Kiến', N'Rach Kien Commune', N'rach_kien', N'82423', N'80', 4),
    (N'28126', N'Long Cang', N'Long Cang', N'Xã Long Cang', N'Long Cang Commune', N'long_cang', N'82420', N'80', 4),
    (N'28132', N'Mỹ Lệ', N'My Le', N'Xã Mỹ Lệ', N'My Le Commune', N'my_le', N'82408', N'80', 4),
    (N'28138', N'Tân Lân', N'Tan Lan', N'Xã Tân Lân', N'Tan Lan Commune', N'tan_lan', N'82407', N'80', 4),
    (N'28144', N'Long Hựu', N'Long Huu', N'Xã Long Hựu', N'Long Huu Commune', N'long_huu', N'82424', N'80', 4),
    (N'28159', N'Cần Giuộc', N'Can Giuoc', N'Xã Cần Giuộc', N'Can Giuoc Commune', N'can_giuoc', N'82506', N'80', 4),
    (N'28165', N'Phước Lý', N'Phuoc Ly', N'Xã Phước Lý', N'Phuoc Ly Commune', N'phuoc_ly', N'82511', N'80', 4),
    (N'28177', N'Mỹ Lộc', N'My Loc', N'Xã Mỹ Lộc', N'My Loc Commune', N'my_loc', N'82509', N'80', 4),
    (N'28201', N'Phước Vĩnh Tây', N'Phuoc Vinh Tay', N'Xã Phước Vĩnh Tây', N'Phuoc Vinh Tay Commune', N'phuoc_vinh_tay', N'82518', N'80', 4),
    (N'28207', N'Tân Tập', N'Tan Tap', N'Xã Tân Tập', N'Tan Tap Commune', N'tan_tap', N'82522', N'80', 4),
    (N'28210', N'Tầm Vu', N'Tam Vu', N'Xã Tầm Vu', N'Tam Vu Commune', N'tam_vu', N'82206', N'80', 4),
    (N'28222', N'Vĩnh Công', N'Vinh Cong', N'Xã Vĩnh Công', N'Vinh Cong Commune', N'vinh_cong', N'82214', N'80', 4),
    (N'28225', N'Thuận Mỹ', N'Thuan My', N'Xã Thuận Mỹ', N'Thuan My Commune', N'thuan_my', N'82210', N'80', 4),
    (N'28243', N'An Lục Long', N'An Luc Long', N'Xã An Lục Long', N'An Luc Long Commune', N'an_luc_long', N'82218', N'80', 4),
    (N'28249', N'Đạo Thạnh', N'Dao Thanh', N'Phường Đạo Thạnh', N'Dao Thanh Ward', N'dao_thanh', N'84113', N'82', 3),
    (N'28261', N'Mỹ Tho', N'My Tho', N'Phường Mỹ Tho', N'My Tho Ward', N'my_tho', N'84123', N'82', 3),
    (N'28270', N'Thới Sơn', N'Thoi Son', N'Phường Thới Sơn', N'Thoi Son Ward', N'thoi_son', N'84122', N'82', 3),
    (N'28273', N'Mỹ Phong', N'My Phong', N'Phường Mỹ Phong', N'My Phong Ward', N'my_phong', N'84112', N'82', 3),
    (N'28285', N'Trung An', N'Trung An', N'Phường Trung An', N'Trung An Ward', N'trung_an', N'84118', N'82', 3),
    (N'28297', N'Long Thuận', N'Long Thuan', N'Phường Long Thuận', N'Long Thuan Ward', N'long_thuan', N'84308', N'82', 3),
    (N'28306', N'Gò Công', N'Go Cong', N'Phường Gò Công', N'Go Cong Ward', N'go_cong', N'84318', N'82', 3),
    (N'28315', N'Bình Xuân', N'Binh Xuan', N'Phường Bình Xuân', N'Binh Xuan Ward', N'binh_xuan', N'84312', N'82', 3),
    (N'28321', N'Tân Phước 1', N'Tan Phuoc 1', N'Xã Tân Phước 1', N'Commune Tan Phuoc 1', N'tan_phuoc_1', N'84719', N'82', 4),
    (N'28327', N'Tân Phước 2', N'Tan Phuoc 2', N'Xã Tân Phước 2', N'Commune Tan Phuoc 2', N'tan_phuoc_2', N'84720', N'82', 4),
    (N'28336', N'Hưng Thạnh', N'Hung Thanh', N'Xã Hưng Thạnh', N'Hung Thanh Commune', N'hung_thanh', N'84712', N'82', 4),
    (N'28345', N'Tân Phước 3', N'Tan Phuoc 3', N'Xã Tân Phước 3', N'Commune Tan Phuoc 3', N'tan_phuoc_3', N'84721', N'82', 4),
    (N'28360', N'Cái Bè', N'Cai Be', N'Xã Cái Bè', N'Cai Be Commune', N'cai_be', N'84906', N'82', 4),
    (N'28366', N'Hậu Mỹ', N'Hau My', N'Xã Hậu Mỹ', N'Hau My Commune', N'hau_my', N'84934', N'82', 4),
    (N'28378', N'Mỹ Thiện', N'My Thien', N'Xã Mỹ Thiện', N'My Thien Commune', N'my_thien', N'84933', N'82', 4),
    (N'28393', N'Hội Cư', N'Hoi Cu', N'Xã Hội Cư', N'Hoi Cu Commune', N'hoi_cu', N'84935', N'82', 4),
    (N'28405', N'Mỹ Đức Tây', N'My Duc Tay', N'Xã Mỹ Đức Tây', N'My Duc Tay Commune', N'my_duc_tay', N'84921', N'82', 4),
    (N'28414', N'Mỹ Lợi', N'My Loi', N'Xã Mỹ Lợi', N'My Loi Commune', N'my_loi', N'84932', N'82', 4),
    (N'28426', N'Thanh Hưng', N'Thanh Hung', N'Xã Thanh Hưng', N'Thanh Hung Commune', N'thanh_hung', N'84931', N'82', 4),
    (N'28429', N'An Hữu', N'An Huu', N'Xã An Hữu', N'An Huu Commune', N'an_huu', N'84927', N'82', 4),
    (N'28435', N'Mỹ Phước Tây', N'My Phuoc Tay', N'Phường Mỹ Phước Tây', N'My Phuoc Tay Ward', N'my_phuoc_tay', N'84864', N'82', 3),
    (N'28436', N'Thanh Hoà', N'Thanh Hoa', N'Phường Thanh Hoà', N'Thanh Hoa Ward', N'thanh_hoa', N'84867', N'82', 3),
    (N'28439', N'Cai Lậy', N'Cai Lay', N'Phường Cai Lậy', N'Cai Lay Ward', N'cai_lay', N'84872', N'82', 3),
    (N'28444', N'Thạnh Phú', N'Thanh Phu', N'Xã Thạnh Phú', N'Thanh Phu Commune', N'thanh_phu', N'84823', N'82', 4),
    (N'28456', N'Mỹ Thành', N'My Thanh', N'Xã Mỹ Thành', N'My Thanh Commune', N'my_thanh', N'84822', N'82', 4),
    (N'28468', N'Tân Phú', N'Tan Phu', N'Xã Tân Phú', N'Tan Phu Commune', N'tan_phu', N'84861', N'82', 4),
    (N'28471', N'Bình Phú', N'Binh Phu', N'Xã Bình Phú', N'Binh Phu Commune', N'binh_phu', N'84806', N'82', 4),
    (N'28477', N'Nhị Quý', N'Nhi Quy', N'Phường Nhị Quý', N'Nhi Quy Ward', N'nhi_quy', N'84871', N'82', 3),
    (N'28501', N'Hiệp Đức', N'Hiep Duc', N'Xã Hiệp Đức', N'Hiep Duc Commune', N'hiep_duc', N'84816', N'82', 4),
    (N'28504', N'Long Tiên', N'Long Tien', N'Xã Long Tiên', N'Long Tien Commune', N'long_tien', N'84815', N'82', 4),
    (N'28516', N'Ngũ Hiệp', N'Ngu Hiep', N'Xã Ngũ Hiệp', N'Ngu Hiep Commune', N'ngu_hiep', N'84821', N'82', 4),
    (N'28519', N'Châu Thành', N'Chau Thanh', N'Xã Châu Thành', N'Chau Thanh Commune', N'chau_thanh', N'84629', N'82', 4),
    (N'28525', N'Tân Hương', N'Tan Huong', N'Xã Tân Hương', N'Tan Huong Commune', N'tan_huong', N'84608', N'82', 4),
    (N'28537', N'Long Hưng', N'Long Hung', N'Xã Long Hưng', N'Long Hung Commune', N'long_hung', N'84621', N'82', 4),
    (N'28543', N'Long Định', N'Long Dinh', N'Xã Long Định', N'Long Dinh Commune', N'long_dinh', N'84614', N'82', 4),
    (N'28564', N'Bình Trưng', N'Binh Trung', N'Xã Bình Trưng', N'Binh Trung Commune', N'binh_trung', N'84619', N'82', 4),
    (N'28576', N'Vĩnh Kim', N'Vinh Kim', N'Xã Vĩnh Kim', N'Vinh Kim Commune', N'vinh_kim', N'84625', N'82', 4),
    (N'28582', N'Kim Sơn', N'Kim Son', N'Xã Kim Sơn', N'Kim Son Commune', N'kim_son', N'84627', N'82', 4),
    (N'28594', N'Chợ Gạo', N'Cho Gao', N'Xã Chợ Gạo', N'Cho Gao Commune', N'cho_gao', N'84506', N'82', 4),
    (N'28603', N'Mỹ Tịnh An', N'My Tinh An', N'Xã Mỹ Tịnh An', N'My Tinh An Commune', N'my_tinh_an', N'84520', N'82', 4),
    (N'28615', N'Lương Hoà Lạc', N'Luong Hoa Lac', N'Xã Lương Hoà Lạc', N'Luong Hoa Lac Commune', N'luong_hoa_lac', N'84523', N'82', 4),
    (N'28627', N'Tân Thuận Bình', N'Tan Thuan Binh', N'Xã Tân Thuận Bình', N'Tan Thuan Binh Commune', N'tan_thuan_binh', N'84510', N'82', 4),
    (N'28633', N'An Thạnh Thuỷ', N'An Thanh Thuy', N'Xã An Thạnh Thuỷ', N'An Thanh Thuy Commune', N'an_thanh_thuy', N'84514', N'82', 4),
    (N'28648', N'Bình Ninh', N'Binh Ninh', N'Xã Bình Ninh', N'Binh Ninh Commune', N'binh_ninh', N'84515', N'82', 4),
    (N'28651', N'Vĩnh Bình', N'Vinh Binh', N'Xã Vĩnh Bình', N'Vinh Binh Commune', N'vinh_binh', N'84406', N'82', 4),
    (N'28660', N'Đồng Sơn', N'Dong Son', N'Xã Đồng Sơn', N'Dong Son Commune', N'dong_son', N'84411', N'82', 4),
    (N'28663', N'Phú Thành', N'Phu Thanh', N'Xã Phú Thành', N'Phu Thanh Commune', N'phu_thanh', N'84419', N'82', 4),
    (N'28678', N'Vĩnh Hựu', N'Vinh Huu', N'Xã Vĩnh Hựu', N'Vinh Huu Commune', N'vinh_huu', N'84415', N'82', 4),
    (N'28687', N'Long Bình', N'Long Binh', N'Xã Long Bình', N'Long Binh Commune', N'long_binh', N'84417', N'82', 4),
    (N'28693', N'Tân Thới', N'Tan Thoi', N'Xã Tân Thới', N'Tan Thoi Commune', N'tan_thoi', N'84210', N'82', 4),
    (N'28696', N'Tân Phú Đông', N'Tan Phu Dong', N'Xã Tân Phú Đông', N'Tan Phu Dong Commune', N'tan_phu_dong', N'84212', N'82', 4),
    (N'28702', N'Tân Hoà', N'Tan Hoa', N'Xã Tân Hoà', N'Tan Hoa Commune', N'tan_hoa', N'84356', N'82', 4),
    (N'28720', N'Gia Thuận', N'Gia Thuan', N'Xã Gia Thuận', N'Gia Thuan Commune', N'gia_thuan', N'84362', N'82', 4),
    (N'28723', N'Tân Đông', N'Tan Dong', N'Xã Tân Đông', N'Tan Dong Commune', N'tan_dong', N'84365', N'82', 4),
    (N'28729', N'Sơn Qui', N'Son Qui', N'Phường Sơn Qui', N'Son Qui Ward', N'son_qui', N'84319', N'82', 3),
    (N'28738', N'Tân Điền', N'Tan Dien', N'Xã Tân Điền', N'Tan Dien Commune', N'tan_dien', N'84359', N'82', 4),
    (N'28747', N'Gò Công Đông', N'Go Cong Dong', N'Xã Gò Công Đông', N'Go Cong Dong Commune', N'go_cong_dong', N'84369', N'82', 4),
    (N'28756', N'Phú Khương', N'Phu Khuong', N'Phường Phú Khương', N'Phu Khuong Ward', N'phu_khuong', N'86111', N'86', 3),
    (N'28777', N'An Hội', N'An Hoi', N'Phường An Hội', N'An Hoi Ward', N'an_hoi', N'86106', N'86', 3),
    (N'28783', N'Sơn Đông', N'Son Dong', N'Phường Sơn Đông', N'Son Dong Ward', N'son_dong', N'86113', N'86', 3),
    (N'28789', N'Bến Tre', N'Ben Tre', N'Phường Bến Tre', N'Ben Tre Ward', N'ben_tre', N'86123', N'86', 3),
    (N'28807', N'Giao Long', N'Giao Long', N'Xã Giao Long', N'Giao Long Commune', N'giao_long', N'86213', N'86', 4),
    (N'28810', N'Phú Túc', N'Phu Tuc', N'Xã Phú Túc', N'Phu Tuc Commune', N'phu_tuc', N'86222', N'86', 4),
    (N'28840', N'Tân Phú', N'Tan Phu', N'Xã Tân Phú', N'Tan Phu Commune', N'tan_phu', N'86227', N'86', 4),
    (N'28858', N'Phú Tân', N'Phu Tan', N'Phường Phú Tân', N'Phu Tan Ward', N'phu_tan', N'86112', N'86', 3),
    (N'28861', N'Tiên Thuỷ', N'Tien Thuy', N'Xã Tiên Thuỷ', N'Tien Thuy Commune', N'tien_thuy', N'86225', N'86', 4),
    (N'28870', N'Chợ Lách', N'Cho Lach', N'Xã Chợ Lách', N'Cho Lach Commune', N'cho_lach', N'86306', N'86', 4),
    (N'28879', N'Phú Phụng', N'Phu Phung', N'Xã Phú Phụng', N'Phu Phung Commune', N'phu_phung', N'86314', N'86', 4),
    (N'28894', N'Vĩnh Thành', N'Vinh Thanh', N'Xã Vĩnh Thành', N'Vinh Thanh Commune', N'vinh_thanh', N'86311', N'86', 4),
    (N'28901', N'Hưng Khánh Trung', N'Hung Khanh Trung', N'Xã Hưng Khánh Trung', N'Hung Khanh Trung Commune', N'hung_khanh_trung', N'86317', N'86', 4),
    (N'28903', N'Mỏ Cày', N'Mo Cay', N'Xã Mỏ Cày', N'Mo Cay Commune', N'mo_cay', N'86506', N'86', 4),
    (N'28915', N'Phước Mỹ Trung', N'Phuoc My Trung', N'Xã Phước Mỹ Trung', N'Phuoc My Trung Commune', N'phuoc_my_trung', N'86406', N'86', 4),
    (N'28921', N'Tân Thành Bình', N'Tan Thanh Binh', N'Xã Tân Thành Bình', N'Tan Thanh Binh Commune', N'tan_thanh_binh', N'86409', N'86', 4),
    (N'28945', N'Đồng Khởi', N'Dong Khoi', N'Xã Đồng Khởi', N'Dong Khoi Commune', N'dong_khoi', N'86523', N'86', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'28948', N'Nhuận Phú Tân', N'Nhuan Phu Tan', N'Xã Nhuận Phú Tân', N'Nhuan Phu Tan Commune', N'nhuan_phu_tan', N'86415', N'86', 4),
    (N'28957', N'An Định', N'An Dinh', N'Xã An Định', N'An Dinh Commune', N'an_dinh', N'86514', N'86', 4),
    (N'28969', N'Thành Thới', N'Thanh Thoi', N'Xã Thành Thới', N'Thanh Thoi Commune', N'thanh_thoi', N'86524', N'86', 4),
    (N'28981', N'Hương Mỹ', N'Huong My', N'Xã Hương Mỹ', N'Huong My Commune', N'huong_my', N'86522', N'86', 4),
    (N'28984', N'Giồng Trôm', N'Giong Trom', N'Xã Giồng Trôm', N'Giong Trom Commune', N'giong_trom', N'86606', N'86', 4),
    (N'28987', N'Lương Hoà', N'Luong Hoa', N'Xã Lương Hoà', N'Luong Hoa Commune', N'luong_hoa', N'86613', N'86', 4),
    (N'28993', N'Lương Phú', N'Luong Phu', N'Xã Lương Phú', N'Luong Phu Commune', N'luong_phu', N'86615', N'86', 4),
    (N'28996', N'Châu Hoà', N'Chau Hoa', N'Xã Châu Hoà', N'Chau Hoa Commune', N'chau_hoa', N'86609', N'86', 4),
    (N'29020', N'Phước Long', N'Phuoc Long', N'Xã Phước Long', N'Phuoc Long Commune', N'phuoc_long', N'86619', N'86', 4),
    (N'29029', N'Tân Hào', N'Tan Hao', N'Xã Tân Hào', N'Tan Hao Commune', N'tan_hao', N'86623', N'86', 4),
    (N'29044', N'Hưng Nhượng', N'Hung Nhuong', N'Xã Hưng Nhượng', N'Hung Nhuong Commune', N'hung_nhuong', N'86626', N'86', 4),
    (N'29050', N'Bình Đại', N'Binh Dai', N'Xã Bình Đại', N'Binh Dai Commune', N'binh_dai', N'86706', N'86', 4),
    (N'29062', N'Phú Thuận', N'Phu Thuan', N'Xã Phú Thuận', N'Phu Thuan Commune', N'phu_thuan', N'86718', N'86', 4),
    (N'29077', N'Lộc Thuận', N'Loc Thuan', N'Xã Lộc Thuận', N'Loc Thuan Commune', N'loc_thuan', N'86713', N'86', 4),
    (N'29083', N'Châu Hưng', N'Chau Hung', N'Xã Châu Hưng', N'Chau Hung Commune', N'chau_hung', N'86719', N'86', 4),
    (N'29089', N'Thạnh Trị', N'Thanh Tri', N'Xã Thạnh Trị', N'Thanh Tri Commune', N'thanh_tri', N'86710', N'86', 4),
    (N'29104', N'Thạnh Phước', N'Thanh Phuoc', N'Xã Thạnh Phước', N'Thanh Phuoc Commune', N'thanh_phuoc', N'86723', N'86', 4),
    (N'29107', N'Thới Thuận', N'Thoi Thuan', N'Xã Thới Thuận', N'Thoi Thuan Commune', N'thoi_thuan', N'86725', N'86', 4),
    (N'29110', N'Ba Tri', N'Ba Tri', N'Xã Ba Tri', N'Ba Tri Commune', N'ba_tri', N'86806', N'86', 4),
    (N'29122', N'Mỹ Chánh Hoà', N'My Chanh Hoa', N'Xã Mỹ Chánh Hoà', N'My Chanh Hoa Commune', N'my_chanh_hoa', N'86830', N'86', 4),
    (N'29125', N'Bảo Thạnh', N'Bao Thanh', N'Xã Bảo Thạnh', N'Bao Thanh Commune', N'bao_thanh', N'86809', N'86', 4),
    (N'29137', N'Tân Xuân', N'Tan Xuan', N'Xã Tân Xuân', N'Tan Xuan Commune', N'tan_xuan', N'86811', N'86', 4),
    (N'29143', N'An Ngãi Trung', N'An Ngai Trung', N'Xã An Ngãi Trung', N'An Ngai Trung Commune', N'an_ngai_trung', N'86819', N'86', 4),
    (N'29158', N'An Hiệp', N'An Hiep', N'Xã An Hiệp', N'An Hiep Commune', N'an_hiep', N'86823', N'86', 4),
    (N'29167', N'Tân Thuỷ', N'Tan Thuy', N'Xã Tân Thuỷ', N'Tan Thuy Commune', N'tan_thuy', N'86828', N'86', 4),
    (N'29182', N'Thạnh Phú', N'Thanh Phu', N'Xã Thạnh Phú', N'Thanh Phu Commune', N'thanh_phu', N'86906', N'86', 4),
    (N'29191', N'Quới Điền', N'Quoi Dien', N'Xã Quới Điền', N'Quoi Dien Commune', N'quoi_dien', N'86910', N'86', 4),
    (N'29194', N'Đại Điền', N'Dai Dien', N'Xã Đại Điền', N'Dai Dien Commune', N'dai_dien', N'86912', N'86', 4),
    (N'29221', N'Thạnh Hải', N'Thanh Hai', N'Xã Thạnh Hải', N'Thanh Hai Commune', N'thanh_hai', N'86921', N'86', 4),
    (N'29224', N'An Qui', N'An Qui', N'Xã An Qui', N'An Qui Commune', N'an_qui', N'86923', N'86', 4),
    (N'29227', N'Thạnh Phong', N'Thanh Phong', N'Xã Thạnh Phong', N'Thanh Phong Commune', N'thanh_phong', N'86920', N'86', 4),
    (N'29242', N'Trà Vinh', N'Tra Vinh', N'Phường Trà Vinh', N'Tra Vinh Ward', N'tra_vinh', N'87116', N'86', 3),
    (N'29254', N'Nguyệt Hoá', N'Nguyet Hoa', N'Phường Nguyệt Hoá', N'Nguyet Hoa Ward', N'nguyet_hoa', N'87117', N'86', 3),
    (N'29263', N'Long Đức', N'Long Duc', N'Phường Long Đức', N'Long Duc Ward', N'long_duc', N'87115', N'86', 3),
    (N'29266', N'Càng Long', N'Cang Long', N'Xã Càng Long', N'Cang Long Commune', N'cang_long', N'87206', N'86', 4),
    (N'29275', N'An Trường', N'An Truong', N'Xã An Trường', N'An Truong Commune', N'an_truong', N'87213', N'86', 4),
    (N'29278', N'Tân An', N'Tan An', N'Xã Tân An', N'Tan An Commune', N'tan_an', N'87215', N'86', 4),
    (N'29287', N'Bình Phú', N'Binh Phu', N'Xã Bình Phú', N'Binh Phu Commune', N'binh_phu', N'87219', N'86', 4),
    (N'29302', N'Nhị Long', N'Nhi Long', N'Xã Nhị Long', N'Nhi Long Commune', N'nhi_long', N'87207', N'86', 4),
    (N'29308', N'Cầu Kè', N'Cau Ke', N'Xã Cầu Kè', N'Cau Ke Commune', N'cau_ke', N'87306', N'86', 4),
    (N'29317', N'An Phú Tân', N'An Phu Tan', N'Xã An Phú Tân', N'An Phu Tan Commune', N'an_phu_tan', N'87311', N'86', 4),
    (N'29329', N'Phong Thạnh', N'Phong Thanh', N'Xã Phong Thạnh', N'Phong Thanh Commune', N'phong_thanh', N'87314', N'86', 4),
    (N'29335', N'Tam Ngãi', N'Tam Ngai', N'Xã Tam Ngãi', N'Tam Ngai Commune', N'tam_ngai', N'87310', N'86', 4),
    (N'29341', N'Tiểu Cần', N'Tieu Can', N'Xã Tiểu Cần', N'Tieu Can Commune', N'tieu_can', N'87406', N'86', 4),
    (N'29362', N'Hùng Hoà', N'Hung Hoa', N'Xã Hùng Hoà', N'Hung Hoa Commune', N'hung_hoa', N'87414', N'86', 4),
    (N'29365', N'Tập Ngãi', N'Tap Ngai', N'Xã Tập Ngãi', N'Tap Ngai Commune', N'tap_ngai', N'87407', N'86', 4),
    (N'29371', N'Tân Hoà', N'Tan Hoa', N'Xã Tân Hoà', N'Tan Hoa Commune', N'tan_hoa', N'87413', N'86', 4),
    (N'29374', N'Châu Thành', N'Chau Thanh', N'Xã Châu Thành', N'Chau Thanh Commune', N'chau_thanh', N'87906', N'86', 4),
    (N'29386', N'Song Lộc', N'Song Loc', N'Xã Song Lộc', N'Song Loc Commune', N'song_loc', N'87915', N'86', 4),
    (N'29398', N'Hoà Thuận', N'Hoa Thuan', N'Phường Hoà Thuận', N'Hoa Thuan Ward', N'hoa_thuan', N'87118', N'86', 3),
    (N'29407', N'Hưng Mỹ', N'Hung My', N'Xã Hưng Mỹ', N'Hung My Commune', N'hung_my', N'87908', N'86', 4),
    (N'29410', N'Hoà Minh', N'Hoa Minh', N'Xã Hoà Minh', N'Hoa Minh Commune', N'hoa_minh', N'87918', N'86', 4),
    (N'29413', N'Long Hoà', N'Long Hoa', N'Xã Long Hoà', N'Long Hoa Commune', N'long_hoa', N'87919', N'86', 4),
    (N'29416', N'Cầu Ngang', N'Cau Ngang', N'Xã Cầu Ngang', N'Cau Ngang Commune', N'cau_ngang', N'87806', N'86', 4),
    (N'29419', N'Mỹ Long', N'My Long', N'Xã Mỹ Long', N'My Long Commune', N'my_long', N'87807', N'86', 4),
    (N'29431', N'Vinh Kim', N'Vinh Kim', N'Xã Vinh Kim', N'Vinh Kim Commune', N'vinh_kim', N'87809', N'86', 4),
    (N'29446', N'Nhị Trường', N'Nhi Truong', N'Xã Nhị Trường', N'Nhi Truong Commune', N'nhi_truong', N'87815', N'86', 4),
    (N'29455', N'Hiệp Mỹ', N'Hiep My', N'Xã Hiệp Mỹ', N'Hiep My Commune', N'hiep_my', N'87821', N'86', 4),
    (N'29461', N'Trà Cú', N'Tra Cu', N'Xã Trà Cú', N'Tra Cu Commune', N'tra_cu', N'87506', N'86', 4),
    (N'29467', N'Tập Sơn', N'Tap Son', N'Xã Tập Sơn', N'Tap Son Commune', N'tap_son', N'87511', N'86', 4),
    (N'29476', N'Lưu Nghiệp Anh', N'Luu Nghiep Anh', N'Xã Lưu Nghiệp Anh', N'Luu Nghiep Anh Commune', N'luu_nghiep_anh', N'87514', N'86', 4),
    (N'29489', N'Hàm Giang', N'Ham Giang', N'Xã Hàm Giang', N'Ham Giang Commune', N'ham_giang', N'87521', N'86', 4),
    (N'29491', N'Đại An', N'Dai An', N'Xã Đại An', N'Dai An Commune', N'dai_an', N'87520', N'86', 4),
    (N'29497', N'Đôn Châu', N'Don Chau', N'Xã Đôn Châu', N'Don Chau Commune', N'don_chau', N'87708', N'86', 4),
    (N'29506', N'Long Hiệp', N'Long Hiep', N'Xã Long Hiệp', N'Long Hiep Commune', N'long_hiep', N'87508', N'86', 4),
    (N'29512', N'Duyên Hải', N'Duyen Hai', N'Phường Duyên Hải', N'Duyen Hai Ward', N'duyen_hai', N'87613', N'86', 3),
    (N'29513', N'Long Thành', N'Long Thanh', N'Xã Long Thành', N'Long Thanh Commune', N'long_thanh', N'87706', N'86', 4),
    (N'29516', N'Trường Long Hoà', N'Truong Long Hoa', N'Phường Trường Long Hoà', N'Truong Long Hoa Ward', N'truong_long_hoa', N'87612', N'86', 3),
    (N'29518', N'Long Hữu', N'Long Huu', N'Xã Long Hữu', N'Long Huu Commune', N'long_huu', N'87609', N'86', 4),
    (N'29530', N'Ngũ Lạc', N'Ngu Lac', N'Xã Ngũ Lạc', N'Ngu Lac Commune', N'ngu_lac', N'87710', N'86', 4),
    (N'29533', N'Long Vĩnh', N'Long Vinh', N'Xã Long Vĩnh', N'Long Vinh Commune', N'long_vinh', N'87711', N'86', 4),
    (N'29536', N'Đông Hải', N'Dong Hai', N'Xã Đông Hải', N'Dong Hai Commune', N'dong_hai', N'87712', N'86', 4),
    (N'29551', N'Long Châu', N'Long Chau', N'Phường Long Châu', N'Long Chau Ward', N'long_chau', N'85118', N'86', 3),
    (N'29557', N'Phước Hậu', N'Phuoc Hau', N'Phường Phước Hậu', N'Phuoc Hau Ward', N'phuoc_hau', N'85119', N'86', 3),
    (N'29566', N'Tân Ngãi', N'Tan Ngai', N'Phường Tân Ngãi', N'Tan Ngai Ward', N'tan_ngai', N'85114', N'86', 3),
    (N'29584', N'An Bình', N'An Binh', N'Xã An Bình', N'An Binh Commune', N'an_binh', N'85211', N'86', 4),
    (N'29590', N'Thanh Đức', N'Thanh Duc', N'Phường Thanh Đức', N'Thanh Duc Ward', N'thanh_duc', N'85117', N'86', 3),
    (N'29593', N'Tân Hạnh', N'Tan Hanh', N'Phường Tân Hạnh', N'Tan Hanh Ward', N'tan_hanh', N'85120', N'86', 3),
    (N'29602', N'Long Hồ', N'Long Ho', N'Xã Long Hồ', N'Long Ho Commune', N'long_ho', N'85206', N'86', 4),
    (N'29611', N'Phú Quới', N'Phu Quoi', N'Xã Phú Quới', N'Phu Quoi Commune', N'phu_quoi', N'85216', N'86', 4),
    (N'29623', N'Nhơn Phú', N'Nhon Phu', N'Xã Nhơn Phú', N'Nhon Phu Commune', N'nhon_phu', N'85813', N'86', 4),
    (N'29638', N'Bình Phước', N'Binh Phuoc', N'Xã Bình Phước', N'Binh Phuoc Commune', N'binh_phuoc', N'85815', N'86', 4),
    (N'29641', N'Cái Nhum', N'Cai Nhum', N'Xã Cái Nhum', N'Cai Nhum Commune', N'cai_nhum', N'85806', N'86', 4),
    (N'29653', N'Tân Long Hội', N'Tan Long Hoi', N'Xã Tân Long Hội', N'Tan Long Hoi Commune', N'tan_long_hoi', N'85818', N'86', 4),
    (N'29659', N'Trung Thành', N'Trung Thanh', N'Xã Trung Thành', N'Trung Thanh Commune', N'trung_thanh', N'85714', N'86', 4),
    (N'29668', N'Quới An', N'Quoi An', N'Xã Quới An', N'Quoi An Commune', N'quoi_an', N'85708', N'86', 4),
    (N'29677', N'Quới Thiện', N'Quoi Thien', N'Xã Quới Thiện', N'Quoi Thien Commune', N'quoi_thien', N'85722', N'86', 4),
    (N'29683', N'Trung Hiệp', N'Trung Hiep', N'Xã Trung Hiệp', N'Trung Hiep Commune', N'trung_hiep', N'85712', N'86', 4),
    (N'29698', N'Trung Ngãi', N'Trung Ngai', N'Xã Trung Ngãi', N'Trung Ngai Commune', N'trung_ngai', N'85719', N'86', 4),
    (N'29701', N'Hiếu Phụng', N'Hieu Phung', N'Xã Hiếu Phụng', N'Hieu Phung Commune', N'hieu_phung', N'85716', N'86', 4),
    (N'29713', N'Hiếu Thành', N'Hieu Thanh', N'Xã Hiếu Thành', N'Hieu Thanh Commune', N'hieu_thanh', N'85724', N'86', 4),
    (N'29719', N'Tam Bình', N'Tam Binh', N'Xã Tam Bình', N'Tam Binh Commune', N'tam_binh', N'85306', N'86', 4),
    (N'29728', N'Cái Ngang', N'Cai Ngang', N'Xã Cái Ngang', N'Cai Ngang Commune', N'cai_ngang', N'85323', N'86', 4),
    (N'29734', N'Hoà Hiệp', N'Hoa Hiep', N'Xã Hoà Hiệp', N'Hoa Hiep Commune', N'hoa_hiep', N'85308', N'86', 4),
    (N'29740', N'Song Phú', N'Song Phu', N'Xã Song Phú', N'Song Phu Commune', N'song_phu', N'85314', N'86', 4),
    (N'29767', N'Ngãi Tứ', N'Ngai Tu', N'Xã Ngãi Tứ', N'Ngai Tu Commune', N'ngai_tu', N'85321', N'86', 4),
    (N'29770', N'Cái Vồn', N'Cai Von', N'Phường Cái Vồn', N'Cai Von Ward', N'cai_von', N'85506', N'86', 3),
    (N'29771', N'Bình Minh', N'Binh Minh', N'Phường Bình Minh', N'Binh Minh Ward', N'binh_minh', N'85514', N'86', 3),
    (N'29785', N'Tân Lược', N'Tan Luoc', N'Xã Tân Lược', N'Tan Luoc Commune', N'tan_luoc', N'85414', N'86', 4),
    (N'29788', N'Mỹ Thuận', N'My Thuan', N'Xã Mỹ Thuận', N'My Thuan Commune', N'my_thuan', N'85408', N'86', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'29800', N'Tân Quới', N'Tan Quoi', N'Xã Tân Quới', N'Tan Quoi Commune', N'tan_quoi', N'85406', N'86', 4),
    (N'29812', N'Đông Thành', N'Dong Thanh', N'Phường Đông Thành', N'Dong Thanh Ward', N'dong_thanh', N'85513', N'86', 3),
    (N'29821', N'Trà Ôn', N'Tra On', N'Xã Trà Ôn', N'Tra On Commune', N'tra_on', N'85606', N'86', 4),
    (N'29830', N'Hoà Bình', N'Hoa Binh', N'Xã Hoà Bình', N'Hoa Binh Commune', N'hoa_binh', N'85615', N'86', 4),
    (N'29836', N'Trà Côn', N'Tra Con', N'Xã Trà Côn', N'Tra Con Commune', N'tra_con', N'85611', N'86', 4),
    (N'29845', N'Vĩnh Xuân', N'Vinh Xuan', N'Xã Vĩnh Xuân', N'Vinh Xuan Commune', N'vinh_xuan', N'85609', N'86', 4),
    (N'29857', N'Lục Sĩ Thành', N'Luc Si Thanh', N'Xã Lục Sĩ Thành', N'Luc Si Thanh Commune', N'luc_si_thanh', N'85618', N'86', 4),
    (N'29869', N'Cao Lãnh', N'Cao Lanh', N'Phường Cao Lãnh', N'Cao Lanh Ward', N'cao_lanh', N'81121', N'82', 3),
    (N'29884', N'Mỹ Ngãi', N'My Ngai', N'Phường Mỹ Ngãi', N'My Ngai Ward', N'my_ngai', N'81110', N'82', 3),
    (N'29888', N'Mỹ Trà', N'My Tra', N'Phường Mỹ Trà', N'My Tra Ward', N'my_tra', N'81108', N'82', 3),
    (N'29905', N'Sa Đéc', N'Sa Dec', N'Phường Sa Đéc', N'Sa Dec Ward', N'sa_dec', N'81815', N'82', 3),
    (N'29926', N'Tân Hồng', N'Tan Hong', N'Xã Tân Hồng', N'Tan Hong Commune', N'tan_hong', N'81415', N'82', 4),
    (N'29929', N'Tân Hộ Cơ', N'Tan Ho Co', N'Xã Tân Hộ Cơ', N'Tan Ho Co Commune', N'tan_ho_co', N'81410', N'82', 4),
    (N'29938', N'Tân Thành', N'Tan Thanh', N'Xã Tân Thành', N'Tan Thanh Commune', N'tan_thanh', N'81416', N'82', 4),
    (N'29944', N'An Phước', N'An Phuoc', N'Xã An Phước', N'An Phuoc Commune', N'an_phuoc', N'81413', N'82', 4),
    (N'29954', N'An Bình', N'An Binh', N'Phường An Bình', N'An Binh Ward', N'an_binh', N'81513', N'82', 3),
    (N'29955', N'Hồng Ngự', N'Hong Ngu', N'Phường Hồng Ngự', N'Hong Ngu Ward', N'hong_ngu', N'81514', N'82', 3),
    (N'29971', N'Thường Phước', N'Thuong Phuoc', N'Xã Thường Phước', N'Thuong Phuoc Commune', N'thuong_phuoc', N'81567', N'82', 4),
    (N'29978', N'Thường Lạc', N'Thuong Lac', N'Phường Thường Lạc', N'Thuong Lac Ward', N'thuong_lac', N'81561', N'82', 3),
    (N'29983', N'Long Khánh', N'Long Khanh', N'Xã Long Khánh', N'Long Khanh Commune', N'long_khanh', N'81568', N'82', 4),
    (N'29992', N'Long Phú Thuận', N'Long Phu Thuan', N'Xã Long Phú Thuận', N'Long Phu Thuan Commune', N'long_phu_thuan', N'81569', N'82', 4),
    (N'30001', N'Tràm Chim', N'Tram Chim', N'Xã Tràm Chim', N'Tram Chim Commune', N'tram_chim', N'81306', N'82', 4),
    (N'30010', N'Tam Nông', N'Tam Nong', N'Xã Tam Nông', N'Tam Nong Commune', N'tam_nong', N'81318', N'82', 4),
    (N'30019', N'An Hoà', N'An Hoa', N'Xã An Hoà', N'An Hoa Commune', N'an_hoa', N'81312', N'82', 4),
    (N'30025', N'Phú Cường', N'Phu Cuong', N'Xã Phú Cường', N'Phu Cuong Commune', N'phu_cuong', N'81307', N'82', 4),
    (N'30028', N'An Long', N'An Long', N'Xã An Long', N'An Long Commune', N'an_long', N'81313', N'82', 4),
    (N'30034', N'Phú Thọ', N'Phu Tho', N'Xã Phú Thọ', N'Phu Tho Commune', N'phu_tho', N'81316', N'82', 4),
    (N'30037', N'Tháp Mười', N'Thap Muoi', N'Xã Tháp Mười', N'Thap Muoi Commune', N'thap_muoi', N'81219', N'82', 4),
    (N'30043', N'Phương Thịnh', N'Phuong Thinh', N'Xã Phương Thịnh', N'Phuong Thinh Commune', N'phuong_thinh', N'81161', N'82', 4),
    (N'30046', N'Trường Xuân', N'Truong Xuan', N'Xã Trường Xuân', N'Truong Xuan Commune', N'truong_xuan', N'81209', N'82', 4),
    (N'30055', N'Mỹ Quí', N'My Qui', N'Xã Mỹ Quí', N'My Qui Commune', N'my_qui', N'81212', N'82', 4),
    (N'30061', N'Đốc Binh Kiều', N'Doc Binh Kieu', N'Xã Đốc Binh Kiều', N'Doc Binh Kieu Commune', N'doc_binh_kieu', N'81217', N'82', 4),
    (N'30073', N'Thanh Mỹ', N'Thanh My', N'Xã Thanh Mỹ', N'Thanh My Commune', N'thanh_my', N'81215', N'82', 4),
    (N'30076', N'Mỹ Thọ', N'My Tho', N'Xã Mỹ Thọ', N'My Tho Commune', N'my_tho', N'81157', N'82', 4),
    (N'30085', N'Ba Sao', N'Ba Sao', N'Xã Ba Sao', N'Ba Sao Commune', N'ba_sao', N'81160', N'82', 4),
    (N'30088', N'Phong Mỹ', N'Phong My', N'Xã Phong Mỹ', N'Phong My Commune', N'phong_my', N'81163', N'82', 4),
    (N'30112', N'Mỹ Hiệp', N'My Hiep', N'Xã Mỹ Hiệp', N'My Hiep Commune', N'my_hiep', N'81172', N'82', 4),
    (N'30118', N'Bình Hàng Trung', N'Binh Hang Trung', N'Xã Bình Hàng Trung', N'Binh Hang Trung Commune', N'binh_hang_trung', N'81169', N'82', 4),
    (N'30130', N'Thanh Bình', N'Thanh Binh', N'Xã Thanh Bình', N'Thanh Binh Commune', N'thanh_binh', N'81606', N'82', 4),
    (N'30154', N'Tân Long', N'Tan Long', N'Xã Tân Long', N'Tan Long Commune', N'tan_long', N'81616', N'82', 4),
    (N'30157', N'Tân Thạnh', N'Tan Thanh', N'Xã Tân Thạnh', N'Tan Thanh Commune', N'tan_thanh', N'81617', N'82', 4),
    (N'30163', N'Bình Thành', N'Binh Thanh', N'Xã Bình Thành', N'Binh Thanh Commune', N'binh_thanh', N'81607', N'82', 4),
    (N'30169', N'Lấp Vò', N'Lap Vo', N'Xã Lấp Vò', N'Lap Vo Commune', N'lap_vo', N'81706', N'82', 4),
    (N'30178', N'Mỹ An Hưng', N'My An Hung', N'Xã Mỹ An Hưng', N'My An Hung Commune', N'my_an_hung', N'81719', N'82', 4),
    (N'30184', N'Tân Khánh Trung', N'Tan Khanh Trung', N'Xã Tân Khánh Trung', N'Tan Khanh Trung Commune', N'tan_khanh_trung', N'81718', N'82', 4),
    (N'30208', N'Hoà Long', N'Hoa Long', N'Xã Hoà Long', N'Hoa Long Commune', N'hoa_long', N'81763', N'82', 4),
    (N'30214', N'Tân Dương', N'Tan Duong', N'Xã Tân Dương', N'Tan Duong Commune', N'tan_duong', N'81758', N'82', 4),
    (N'30226', N'Lai Vung', N'Lai Vung', N'Xã Lai Vung', N'Lai Vung Commune', N'lai_vung', N'81768', N'82', 4),
    (N'30235', N'Phong Hoà', N'Phong Hoa', N'Xã Phong Hoà', N'Phong Hoa Commune', N'phong_hoa', N'81767', N'82', 4),
    (N'30244', N'Phú Hựu', N'Phu Huu', N'Xã Phú Hựu', N'Phu Huu Commune', N'phu_huu', N'81914', N'82', 4),
    (N'30253', N'Tân Nhuận Đông', N'Tan Nhuan Dong', N'Xã Tân Nhuận Đông', N'Tan Nhuan Dong Commune', N'tan_nhuan_dong', N'81909', N'82', 4),
    (N'30259', N'Tân Phú Trung', N'Tan Phu Trung', N'Xã Tân Phú Trung', N'Tan Phu Trung Commune', N'tan_phu_trung', N'81911', N'82', 4),
    (N'30292', N'Bình Đức', N'Binh Duc', N'Phường Bình Đức', N'Binh Duc Ward', N'binh_duc', N'90112', N'91', 3),
    (N'30301', N'Mỹ Thới', N'My Thoi', N'Phường Mỹ Thới', N'My Thoi Ward', N'my_thoi', N'90117', N'91', 3),
    (N'30307', N'Long Xuyên', N'Long Xuyen', N'Phường Long Xuyên', N'Long Xuyen Ward', N'long_xuyen', N'90119', N'91', 3),
    (N'30313', N'Mỹ Hoà Hưng', N'My Hoa Hung', N'Xã Mỹ Hoà Hưng', N'My Hoa Hung Commune', N'my_hoa_hung', N'90111', N'91', 4),
    (N'30316', N'Châu Đốc', N'Chau Doc', N'Phường Châu Đốc', N'Chau Doc Ward', N'chau_doc', N'90513', N'91', 3),
    (N'30325', N'Vĩnh Tế', N'Vinh Te', N'Phường Vĩnh Tế', N'Vinh Te Ward', N'vinh_te', N'90509', N'91', 3),
    (N'30337', N'An Phú', N'An Phu', N'Xã An Phú', N'An Phu Commune', N'an_phu', N'90456', N'91', 4),
    (N'30341', N'Khánh Bình', N'Khanh Binh', N'Xã Khánh Bình', N'Khanh Binh Commune', N'khanh_binh', N'90461', N'91', 4),
    (N'30346', N'Nhơn Hội', N'Nhon Hoi', N'Xã Nhơn Hội', N'Nhon Hoi Commune', N'nhon_hoi', N'90462', N'91', 4),
    (N'30352', N'Phú Hữu', N'Phu Huu', N'Xã Phú Hữu', N'Phu Huu Commune', N'phu_huu', N'90458', N'91', 4),
    (N'30367', N'Vĩnh Hậu', N'Vinh Hau', N'Xã Vĩnh Hậu', N'Vinh Hau Commune', N'vinh_hau', N'90469', N'91', 4),
    (N'30376', N'Tân Châu', N'Tan Chau', N'Phường Tân Châu', N'Tan Chau Ward', N'tan_chau', N'90420', N'91', 3),
    (N'30377', N'Long Phú', N'Long Phu', N'Phường Long Phú', N'Long Phu Ward', N'long_phu', N'90418', N'91', 3),
    (N'30385', N'Vĩnh Xương', N'Vinh Xuong', N'Xã Vĩnh Xương', N'Vinh Xuong Commune', N'vinh_xuong', N'90410', N'91', 4),
    (N'30388', N'Tân An', N'Tan An', N'Xã Tân An', N'Tan An Commune', N'tan_an', N'90413', N'91', 4),
    (N'30403', N'Châu Phong', N'Chau Phong', N'Xã Châu Phong', N'Chau Phong Commune', N'chau_phong', N'90415', N'91', 4),
    (N'30406', N'Phú Tân', N'Phu Tan', N'Xã Phú Tân', N'Phu Tan Commune', N'phu_tan', N'90324', N'91', 4),
    (N'30409', N'Chợ Vàm', N'Cho Vam', N'Xã Chợ Vàm', N'Cho Vam Commune', N'cho_vam', N'90310', N'91', 4),
    (N'30421', N'Phú Lâm', N'Phu Lam', N'Xã Phú Lâm', N'Phu Lam Commune', N'phu_lam', N'90311', N'91', 4),
    (N'30430', N'Hoà Lạc', N'Hoa Lac', N'Xã Hoà Lạc', N'Hoa Lac Commune', N'hoa_lac', N'90315', N'91', 4),
    (N'30436', N'Phú An', N'Phu An', N'Xã Phú An', N'Phu An Commune', N'phu_an', N'90308', N'91', 4),
    (N'30445', N'Bình Thạnh Đông', N'Binh Thanh Dong', N'Xã Bình Thạnh Đông', N'Binh Thanh Dong Commune', N'binh_thanh_dong', N'90320', N'91', 4),
    (N'30463', N'Châu Phú', N'Chau Phu', N'Xã Châu Phú', N'Chau Phu Commune', N'chau_phu', N'90619', N'91', 4),
    (N'30469', N'Mỹ Đức', N'My Duc', N'Xã Mỹ Đức', N'My Duc Commune', N'my_duc', N'90610', N'91', 4),
    (N'30478', N'Vĩnh Thạnh Trung', N'Vinh Thanh Trung', N'Xã Vĩnh Thạnh Trung', N'Vinh Thanh Trung Commune', N'vinh_thanh_trung', N'90607', N'91', 4),
    (N'30481', N'Thạnh Mỹ Tây', N'Thanh My Tay', N'Xã Thạnh Mỹ Tây', N'Thanh My Tay Commune', N'thanh_my_tay', N'90613', N'91', 4),
    (N'30487', N'Bình Mỹ', N'Binh My', N'Xã Bình Mỹ', N'Binh My Commune', N'binh_my', N'90617', N'91', 4),
    (N'30502', N'Thới Sơn', N'Thoi Son', N'Phường Thới Sơn', N'Thoi Son Ward', N'thoi_son', N'90712', N'91', 3),
    (N'30505', N'Chi Lăng', N'Chi Lang', N'Phường Chi Lăng', N'Chi Lang Ward', N'chi_lang', N'90715', N'91', 3),
    (N'30520', N'Tịnh Biên', N'Tinh Bien', N'Phường Tịnh Biên', N'Tinh Bien Ward', N'tinh_bien', N'90706', N'91', 3),
    (N'30526', N'An Cư', N'An Cu', N'Xã An Cư', N'An Cu Commune', N'an_cu', N'90708', N'91', 4),
    (N'30538', N'Núi Cấm', N'Nui Cam', N'Xã Núi Cấm', N'Nui Cam Commune', N'nui_cam', N'90720', N'91', 4),
    (N'30544', N'Tri Tôn', N'Tri Ton', N'Xã Tri Tôn', N'Tri Ton Commune', N'tri_ton', N'90806', N'91', 4),
    (N'30547', N'Ba Chúc', N'Ba Chuc', N'Xã Ba Chúc', N'Ba Chuc Commune', N'ba_chuc', N'90809', N'91', 4),
    (N'30568', N'Vĩnh Gia', N'Vinh Gia', N'Xã Vĩnh Gia', N'Vinh Gia Commune', N'vinh_gia', N'90811', N'91', 4),
    (N'30577', N'Ô Lâm', N'O Lam', N'Xã Ô Lâm', N'O Lam Commune', N'o_lam', N'90817', N'91', 4),
    (N'30580', N'Cô Tô', N'Co To', N'Xã Cô Tô', N'Co To Commune', N'co_to', N'90818', N'91', 4),
    (N'30589', N'An Châu', N'An Chau', N'Xã An Châu', N'An Chau Commune', N'an_chau', N'90906', N'91', 4),
    (N'30595', N'Cần Đăng', N'Can Dang', N'Xã Cần Đăng', N'Can Dang Commune', N'can_dang', N'90910', N'91', 4),
    (N'30604', N'Vĩnh An', N'Vinh An', N'Xã Vĩnh An', N'Vinh An Commune', N'vinh_an', N'90913', N'91', 4),
    (N'30607', N'Bình Hoà', N'Binh Hoa', N'Xã Bình Hoà', N'Binh Hoa Commune', N'binh_hoa', N'90908', N'91', 4),
    (N'30619', N'Vĩnh Hanh', N'Vinh Hanh', N'Xã Vĩnh Hanh', N'Vinh Hanh Commune', N'vinh_hanh', N'90911', N'91', 4),
    (N'30628', N'Chợ Mới', N'Cho Moi', N'Xã Chợ Mới', N'Cho Moi Commune', N'cho_moi', N'90206', N'91', 4),
    (N'30631', N'Long Điền', N'Long Dien', N'Xã Long Điền', N'Long Dien Commune', N'long_dien', N'90225', N'91', 4),
    (N'30643', N'Cù Lao Giêng', N'Cu Lao Gieng', N'Xã Cù Lao Giêng', N'Cu Lao Gieng Commune', N'cu_lao_gieng', N'90224', N'91', 4),
    (N'30658', N'Nhơn Mỹ', N'Nhon My', N'Xã Nhơn Mỹ', N'Nhon My Commune', N'nhon_my', N'90209', N'91', 4),
    (N'30664', N'Long Kiến', N'Long Kien', N'Xã Long Kiến', N'Long Kien Commune', N'long_kien', N'90217', N'91', 4),
    (N'30673', N'Hội An', N'Hoi An', N'Xã Hội An', N'Hoi An Commune', N'hoi_an', N'90221', N'91', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'30682', N'Thoại Sơn', N'Thoai Son', N'Xã Thoại Sơn', N'Thoai Son Commune', N'thoai_son', N'90973', N'91', 4),
    (N'30685', N'Phú Hoà', N'Phu Hoa', N'Xã Phú Hoà', N'Phu Hoa Commune', N'phu_hoa', N'90961', N'91', 4),
    (N'30688', N'Óc Eo', N'Oc Eo', N'Xã Óc Eo', N'Oc Eo Commune', N'oc_eo', N'90969', N'91', 4),
    (N'30691', N'Tây Phú', N'Tay Phu', N'Xã Tây Phú', N'Tay Phu Commune', N'tay_phu', N'90966', N'91', 4),
    (N'30697', N'Vĩnh Trạch', N'Vinh Trach', N'Xã Vĩnh Trạch', N'Vinh Trach Commune', N'vinh_trach', N'90962', N'91', 4),
    (N'30709', N'Định Mỹ', N'Dinh My', N'Xã Định Mỹ', N'Dinh My Commune', N'dinh_my', N'90963', N'91', 4),
    (N'30742', N'Rạch Giá', N'Rach Gia', N'Phường Rạch Giá', N'Rach Gia Ward', N'rach_gia', N'91118', N'91', 3),
    (N'30760', N'Vĩnh Thông', N'Vinh Thong', N'Phường Vĩnh Thông', N'Vinh Thong Ward', N'vinh_thong', N'91110', N'91', 3),
    (N'30766', N'Tô Châu', N'To Chau', N'Phường Tô Châu', N'To Chau Ward', N'to_chau', N'91510', N'91', 3),
    (N'30769', N'Hà Tiên', N'Ha Tien', N'Phường Hà Tiên', N'Ha Tien Ward', N'ha_tien', N'91513', N'91', 3),
    (N'30781', N'Tiên Hải', N'Tien Hai', N'Xã Tiên Hải', N'Tien Hai Commune', N'tien_hai', N'91511', N'91', 4),
    (N'30787', N'Kiên Lương', N'Kien Luong', N'Xã Kiên Lương', N'Kien Luong Commune', N'kien_luong', N'91606', N'91', 4),
    (N'30790', N'Hoà Điền', N'Hoa Dien', N'Xã Hoà Điền', N'Hoa Dien Commune', N'hoa_dien', N'91608', N'91', 4),
    (N'30793', N'Vĩnh Điều', N'Vinh Dieu', N'Xã Vĩnh Điều', N'Vinh Dieu Commune', N'vinh_dieu', N'91408', N'91', 4),
    (N'30796', N'Giang Thành', N'Giang Thanh', N'Xã Giang Thành', N'Giang Thanh Commune', N'giang_thanh', N'91411', N'91', 4),
    (N'30811', N'Sơn Hải', N'Son Hai', N'Xã Sơn Hải', N'Son Hai Commune', N'son_hai', N'91612', N'91', 4),
    (N'30814', N'Hòn Nghệ', N'Hon Nghe', N'Xã Hòn Nghệ', N'Hon Nghe Commune', N'hon_nghe', N'91613', N'91', 4),
    (N'30817', N'Hòn Đất', N'Hon Dat', N'Xã Hòn Đất', N'Hon Dat Commune', N'hon_dat', N'91306', N'91', 4),
    (N'30823', N'Bình Sơn', N'Binh Son', N'Xã Bình Sơn', N'Binh Son Commune', N'binh_son', N'91309', N'91', 4),
    (N'30826', N'Bình Giang', N'Binh Giang', N'Xã Bình Giang', N'Binh Giang Commune', N'binh_giang', N'91310', N'91', 4),
    (N'30835', N'Sơn Kiên', N'Son Kien', N'Xã Sơn Kiên', N'Son Kien Commune', N'son_kien', N'91313', N'91', 4),
    (N'30838', N'Mỹ Thuận', N'My Thuan', N'Xã Mỹ Thuận', N'My Thuan Commune', N'my_thuan', N'91319', N'91', 4),
    (N'30850', N'Tân Hiệp', N'Tan Hiep', N'Xã Tân Hiệp', N'Tan Hiep Commune', N'tan_hiep', N'91206', N'91', 4),
    (N'30856', N'Tân Hội', N'Tan Hoi', N'Xã Tân Hội', N'Tan Hoi Commune', N'tan_hoi', N'91210', N'91', 4),
    (N'30874', N'Thạnh Đông', N'Thanh Dong', N'Xã Thạnh Đông', N'Thanh Dong Commune', N'thanh_dong', N'91217', N'91', 4),
    (N'30880', N'Châu Thành', N'Chau Thanh', N'Xã Châu Thành', N'Chau Thanh Commune', N'chau_thanh', N'91717', N'91', 4),
    (N'30886', N'Thạnh Lộc', N'Thanh Loc', N'Xã Thạnh Lộc', N'Thanh Loc Commune', N'thanh_loc', N'91711', N'91', 4),
    (N'30898', N'Bình An', N'Binh An', N'Xã Bình An', N'Binh An Commune', N'binh_an', N'91714', N'91', 4),
    (N'30904', N'Giồng Riềng', N'Giong Rieng', N'Xã Giồng Riềng', N'Giong Rieng Commune', N'giong_rieng', N'92306', N'91', 4),
    (N'30910', N'Thạnh Hưng', N'Thanh Hung', N'Xã Thạnh Hưng', N'Thanh Hung Commune', N'thanh_hung', N'92308', N'91', 4),
    (N'30928', N'Ngọc Chúc', N'Ngoc Chuc', N'Xã Ngọc Chúc', N'Ngoc Chuc Commune', N'ngoc_chuc', N'92317', N'91', 4),
    (N'30934', N'Hoà Hưng', N'Hoa Hung', N'Xã Hoà Hưng', N'Hoa Hung Commune', N'hoa_hung', N'92320', N'91', 4),
    (N'30943', N'Long Thạnh', N'Long Thanh', N'Xã Long Thạnh', N'Long Thanh Commune', N'long_thanh', N'92313', N'91', 4),
    (N'30949', N'Hoà Thuận', N'Hoa Thuan', N'Xã Hoà Thuận', N'Hoa Thuan Commune', N'hoa_thuan', N'92316', N'91', 4),
    (N'30952', N'Gò Quao', N'Go Quao', N'Xã Gò Quao', N'Go Quao Commune', N'go_quao', N'92206', N'91', 4),
    (N'30958', N'Định Hoà', N'Dinh Hoa', N'Xã Định Hoà', N'Dinh Hoa Commune', N'dinh_hoa', N'92210', N'91', 4),
    (N'30970', N'Vĩnh Hoà Hưng', N'Vinh Hoa Hung', N'Xã Vĩnh Hoà Hưng', N'Vinh Hoa Hung Commune', N'vinh_hoa_hung', N'92217', N'91', 4),
    (N'30982', N'Vĩnh Tuy', N'Vinh Tuy', N'Xã Vĩnh Tuy', N'Vinh Tuy Commune', N'vinh_tuy', N'92216', N'91', 4),
    (N'30985', N'An Biên', N'An Bien', N'Xã An Biên', N'An Bien Commune', N'an_bien', N'91815', N'91', 4),
    (N'30988', N'Tây Yên', N'Tay Yen', N'Xã Tây Yên', N'Tay Yen Commune', N'tay_yen', N'91809', N'91', 4),
    (N'31006', N'Đông Thái', N'Dong Thai', N'Xã Đông Thái', N'Dong Thai Commune', N'dong_thai', N'91813', N'91', 4),
    (N'31012', N'Vĩnh Hoà', N'Vinh Hoa', N'Xã Vĩnh Hoà', N'Vinh Hoa Commune', N'vinh_hoa', N'92008', N'91', 4),
    (N'31018', N'An Minh', N'An Minh', N'Xã An Minh', N'An Minh Commune', N'an_minh', N'91917', N'91', 4),
    (N'31024', N'Đông Hoà', N'Dong Hoa', N'Xã Đông Hoà', N'Dong Hoa Commune', N'dong_hoa', N'91908', N'91', 4),
    (N'31027', N'U Minh Thượng', N'U Minh Thuong', N'Xã U Minh Thượng', N'U Minh Thuong Commune', N'u_minh_thuong', N'92012', N'91', 4),
    (N'31031', N'Tân Thạnh', N'Tan Thanh', N'Xã Tân Thạnh', N'Tan Thanh Commune', N'tan_thanh', N'91910', N'91', 4),
    (N'31036', N'Đông Hưng', N'Dong Hung', N'Xã Đông Hưng', N'Dong Hung Commune', N'dong_hung', N'91918', N'91', 4),
    (N'31042', N'Vân Khánh', N'Van Khanh', N'Xã Vân Khánh', N'Van Khanh Commune', N'van_khanh', N'91913', N'91', 4),
    (N'31051', N'Vĩnh Phong', N'Vinh Phong', N'Xã Vĩnh Phong', N'Vinh Phong Commune', N'vinh_phong', N'92113', N'91', 4),
    (N'31064', N'Vĩnh Bình', N'Vinh Binh', N'Xã Vĩnh Bình', N'Vinh Binh Commune', N'vinh_binh', N'92114', N'91', 4),
    (N'31069', N'Vĩnh Thuận', N'Vinh Thuan', N'Xã Vĩnh Thuận', N'Vinh Thuan Commune', N'vinh_thuan', N'92112', N'91', 4),
    (N'31078', N'Phú Quốc', N'Phu Quoc', N'Đặc khu Phú Quốc', N'Phu Quoc Special administrative region', N'phu_quoc', N'92516', N'91', 5),
    (N'31105', N'Thổ Châu', N'Tho Chau', N'Đặc khu Thổ Châu', N'Tho Chau Special administrative region', N'tho_chau', N'92515', N'91', 5),
    (N'31108', N'Kiên Hải', N'Kien Hai', N'Đặc khu Kiên Hải', N'Kien Hai Special administrative region', N'kien_hai', N'92410', N'91', 5),
    (N'31120', N'Cái Khế', N'Cai Khe', N'Phường Cái Khế', N'Cai Khe Ward', N'cai_khe', N'94107', N'92', 3),
    (N'31135', N'Ninh Kiều', N'Ninh Kieu', N'Phường Ninh Kiều', N'Ninh Kieu Ward', N'ninh_kieu', N'94119', N'92', 3),
    (N'31147', N'Tân An', N'Tan An', N'Phường Tân An', N'Tan An Ward', N'tan_an', N'94120', N'92', 3),
    (N'31150', N'An Bình', N'An Binh', N'Phường An Bình', N'An Binh Ward', N'an_binh', N'94118', N'92', 3),
    (N'31153', N'Ô Môn', N'O Mon', N'Phường Ô Môn', N'O Mon Ward', N'o_mon', N'94313', N'92', 3),
    (N'31157', N'Thới Long', N'Thoi Long', N'Phường Thới Long', N'Thoi Long Ward', N'thoi_long', N'94310', N'92', 3),
    (N'31162', N'Phước Thới', N'Phuoc Thoi', N'Phường Phước Thới', N'Phuoc Thoi Ward', N'phuoc_thoi', N'94308', N'92', 3),
    (N'31168', N'Bình Thuỷ', N'Binh Thuy', N'Phường Bình Thuỷ', N'Binh Thuy Ward', N'binh_thuy', N'94206', N'92', 3),
    (N'31174', N'Thới An Đông', N'Thoi An Dong', N'Phường Thới An Đông', N'Thoi An Dong Ward', N'thoi_an_dong', N'94210', N'92', 3),
    (N'31183', N'Long Tuyền', N'Long Tuyen', N'Phường Long Tuyền', N'Long Tuyen Ward', N'long_tuyen', N'94211', N'92', 3),
    (N'31186', N'Cái Răng', N'Cai Rang', N'Phường Cái Răng', N'Cai Rang Ward', N'cai_rang', N'94913', N'92', 3),
    (N'31201', N'Hưng Phú', N'Hung Phu', N'Phường Hưng Phú', N'Hung Phu Ward', N'hung_phu', N'94912', N'92', 3),
    (N'31207', N'Thốt Nốt', N'Thot Not', N'Phường Thốt Nốt', N'Thot Not Ward', N'thot_not', N'94406', N'92', 3),
    (N'31213', N'Tân Lộc', N'Tan Loc', N'Phường Tân Lộc', N'Tan Loc Ward', N'tan_loc', N'94412', N'92', 3),
    (N'31217', N'Trung Nhứt', N'Trung Nhut', N'Phường Trung Nhứt', N'Trung Nhut Ward', N'trung_nhut', N'94409', N'92', 3),
    (N'31228', N'Thuận Hưng', N'Thuan Hung', N'Phường Thuận Hưng', N'Thuan Hung Ward', N'thuan_hung', N'94413', N'92', 3),
    (N'31231', N'Thạnh An', N'Thanh An', N'Xã Thạnh An', N'Thanh An Commune', N'thanh_an', N'94512', N'92', 4),
    (N'31232', N'Vĩnh Thạnh', N'Vinh Thanh', N'Xã Vĩnh Thạnh', N'Vinh Thanh Commune', N'vinh_thanh', N'94506', N'92', 4),
    (N'31237', N'Vĩnh Trinh', N'Vinh Trinh', N'Xã Vĩnh Trinh', N'Vinh Trinh Commune', N'vinh_trinh', N'94516', N'92', 4),
    (N'31246', N'Thạnh Quới', N'Thanh Quoi', N'Xã Thạnh Quới', N'Thanh Quoi Commune', N'thanh_quoi', N'94508', N'92', 4),
    (N'31249', N'Thạnh Phú', N'Thanh Phu', N'Xã Thạnh Phú', N'Thanh Phu Commune', N'thanh_phu', N'94611', N'92', 4),
    (N'31255', N'Trung Hưng', N'Trung Hung', N'Xã Trung Hưng', N'Trung Hung Commune', N'trung_hung', N'94610', N'92', 4),
    (N'31258', N'Thới Lai', N'Thoi Lai', N'Xã Thới Lai', N'Thoi Lai Commune', N'thoi_lai', N'94706', N'92', 4),
    (N'31261', N'Cờ Đỏ', N'Co Do', N'Xã Cờ Đỏ', N'Co Do Commune', N'co_do', N'94606', N'92', 4),
    (N'31264', N'Thới Hưng', N'Thoi Hung', N'Xã Thới Hưng', N'Thoi Hung Commune', N'thoi_hung', N'94607', N'92', 4),
    (N'31273', N'Đông Hiệp', N'Dong Hiep', N'Xã Đông Hiệp', N'Dong Hiep Commune', N'dong_hiep', N'94615', N'92', 4),
    (N'31282', N'Đông Thuận', N'Dong Thuan', N'Xã Đông Thuận', N'Dong Thuan Commune', N'dong_thuan', N'94712', N'92', 4),
    (N'31288', N'Trường Thành', N'Truong Thanh', N'Xã Trường Thành', N'Truong Thanh Commune', N'truong_thanh', N'94718', N'92', 4),
    (N'31294', N'Trường Xuân', N'Truong Xuan', N'Xã Trường Xuân', N'Truong Xuan Commune', N'truong_xuan', N'94716', N'92', 4),
    (N'31299', N'Phong Điền', N'Phong Dien', N'Xã Phong Điền', N'Phong Dien Commune', N'phong_dien', N'94806', N'92', 4),
    (N'31309', N'Trường Long', N'Truong Long', N'Xã Trường Long', N'Truong Long Commune', N'truong_long', N'94810', N'92', 4),
    (N'31315', N'Nhơn Ái', N'Nhon Ai', N'Xã Nhơn Ái', N'Nhon Ai Commune', N'nhon_ai', N'94811', N'92', 4),
    (N'31321', N'Vị Thanh', N'Vi Thanh', N'Phường Vị Thanh', N'Vi Thanh Ward', N'vi_thanh', N'95115', N'92', 3),
    (N'31333', N'Vị Tân', N'Vi Tan', N'Phường Vị Tân', N'Vi Tan Ward', N'vi_tan', N'95109', N'92', 3),
    (N'31338', N'Hoả Lựu', N'Hoa Luu', N'Xã Hoả Lựu', N'Hoa Luu Commune', N'hoa_luu', N'95112', N'92', 4),
    (N'31340', N'Ngã Bảy', N'Nga Bay', N'Phường Ngã Bảy', N'Nga Bay Ward', N'nga_bay', N'95606', N'92', 3),
    (N'31342', N'Tân Hoà', N'Tan Hoa', N'Xã Tân Hoà', N'Tan Hoa Commune', N'tan_hoa', N'95811', N'92', 4),
    (N'31348', N'Trường Long Tây', N'Truong Long Tay', N'Xã Trường Long Tây', N'Truong Long Tay Commune', N'truong_long_tay', N'95810', N'92', 4),
    (N'31360', N'Thạnh Xuân', N'Thanh Xuan', N'Xã Thạnh Xuân', N'Thanh Xuan Commune', N'thanh_xuan', N'95813', N'92', 4),
    (N'31366', N'Châu Thành', N'Chau Thanh', N'Xã Châu Thành', N'Chau Thanh Commune', N'chau_thanh', N'95715', N'92', 4),
    (N'31369', N'Đông Phước', N'Dong Phuoc', N'Xã Đông Phước', N'Dong Phuoc Commune', N'dong_phuoc', N'95716', N'92', 4),
    (N'31378', N'Phú Hữu', N'Phu Huu', N'Xã Phú Hữu', N'Phu Huu Commune', N'phu_huu', N'95707', N'92', 4),
    (N'31393', N'Hoà An', N'Hoa An', N'Xã Hoà An', N'Hoa An Commune', N'hoa_an', N'95518', N'92', 4),
    (N'31396', N'Hiệp Hưng', N'Hiep Hung', N'Xã Hiệp Hưng', N'Hiep Hung Commune', N'hiep_hung', N'95509', N'92', 4),
    (N'31399', N'Tân Bình', N'Tan Binh', N'Xã Tân Bình', N'Tan Binh Commune', N'tan_binh', N'95516', N'92', 4),
    (N'31408', N'Thạnh Hoà', N'Thanh Hoa', N'Xã Thạnh Hoà', N'Thanh Hoa Commune', N'thanh_hoa', N'95514', N'92', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'31411', N'Đại Thành', N'Dai Thanh', N'Phường Đại Thành', N'Dai Thanh Ward', N'dai_thanh', N'95607', N'92', 3),
    (N'31420', N'Phụng Hiệp', N'Phung Hiep', N'Xã Phụng Hiệp', N'Phung Hiep Commune', N'phung_hiep', N'95507', N'92', 4),
    (N'31426', N'Phương Bình', N'Phuong Binh', N'Xã Phương Bình', N'Phuong Binh Commune', N'phuong_binh', N'95519', N'92', 4),
    (N'31432', N'Tân Phước Hưng', N'Tan Phuoc Hung', N'Xã Tân Phước Hưng', N'Tan Phuoc Hung Commune', N'tan_phuoc_hung', N'95511', N'92', 4),
    (N'31441', N'Vị Thuỷ', N'Vi Thuy', N'Xã Vị Thuỷ', N'Vi Thuy Commune', N'vi_thuy', N'95216', N'92', 4),
    (N'31453', N'Vĩnh Thuận Đông', N'Vinh Thuan Dong', N'Xã Vĩnh Thuận Đông', N'Vinh Thuan Dong Commune', N'vinh_thuan_dong', N'95313', N'92', 4),
    (N'31459', N'Vĩnh Tường', N'Vinh Tuong', N'Xã Vĩnh Tường', N'Vinh Tuong Commune', N'vinh_tuong', N'95209', N'92', 4),
    (N'31465', N'Vị Thanh 1', N'Vi Thanh 1', N'Xã Vị Thanh 1', N'Commune Vi Thanh 1', N'vi_thanh_1', N'95212', N'92', 4),
    (N'31471', N'Long Mỹ', N'Long My', N'Phường Long Mỹ', N'Long My Ward', N'long_my', N'95415', N'92', 3),
    (N'31473', N'Long Bình', N'Long Binh', N'Phường Long Bình', N'Long Binh Ward', N'long_binh', N'95411', N'92', 3),
    (N'31480', N'Long Phú 1', N'Long Phu 1', N'Phường Long Phú 1', N'Ward Long Phu 1', N'long_phu_1', N'95409', N'92', 3),
    (N'31489', N'Vĩnh Viễn', N'Vinh Vien', N'Xã Vĩnh Viễn', N'Vinh Vien Commune', N'vinh_vien', N'95306', N'92', 4),
    (N'31492', N'Lương Tâm', N'Luong Tam', N'Xã Lương Tâm', N'Luong Tam Commune', N'luong_tam', N'95309', N'92', 4),
    (N'31495', N'Xà Phiên', N'Xa Phien', N'Xã Xà Phiên', N'Xa Phien Commune', N'xa_phien', N'95310', N'92', 4),
    (N'31507', N'Sóc Trăng', N'Soc Trang', N'Phường Sóc Trăng', N'Soc Trang Ward', N'soc_trang', N'96117', N'92', 3),
    (N'31510', N'Phú Lợi', N'Phu Loi', N'Phường Phú Lợi', N'Phu Loi Ward', N'phu_loi', N'96116', N'92', 3),
    (N'31528', N'Kế Sách', N'Ke Sach', N'Xã Kế Sách', N'Ke Sach Commune', N'ke_sach', N'96306', N'92', 4),
    (N'31531', N'An Lạc Thôn', N'An Lac Thon', N'Xã An Lạc Thôn', N'An Lac Thon Commune', N'an_lac_thon', N'96313', N'92', 4),
    (N'31537', N'Phong Nẫm', N'Phong Nam', N'Xã Phong Nẫm', N'Phong Nam Commune', N'phong_nam', N'96312', N'92', 4),
    (N'31540', N'Thới An Hội', N'Thoi An Hoi', N'Xã Thới An Hội', N'Thoi An Hoi Commune', N'thoi_an_hoi', N'96307', N'92', 4),
    (N'31552', N'Nhơn Mỹ', N'Nhon My', N'Xã Nhơn Mỹ', N'Nhon My Commune', N'nhon_my', N'96310', N'92', 4),
    (N'31561', N'Đại Hải', N'Dai Hai', N'Xã Đại Hải', N'Dai Hai Commune', N'dai_hai', N'96317', N'92', 4),
    (N'31567', N'Mỹ Tú', N'My Tu', N'Xã Mỹ Tú', N'My Tu Commune', N'my_tu', N'96460', N'92', 4),
    (N'31569', N'Phú Tâm', N'Phu Tam', N'Xã Phú Tâm', N'Phu Tam Commune', N'phu_tam', N'96407', N'92', 4),
    (N'31570', N'Hồ Đắc Kiện', N'Ho Dac Kien', N'Xã Hồ Đắc Kiện', N'Ho Dac Kien Commune', N'ho_dac_kien', N'96408', N'92', 4),
    (N'31579', N'Long Hưng', N'Long Hung', N'Xã Long Hưng', N'Long Hung Commune', N'long_hung', N'96457', N'92', 4),
    (N'31582', N'Thuận Hoà', N'Thuan Hoa', N'Xã Thuận Hoà', N'Thuan Hoa Commune', N'thuan_hoa', N'96409', N'92', 4),
    (N'31591', N'Mỹ Hương', N'My Huong', N'Xã Mỹ Hương', N'My Huong Commune', N'my_huong', N'96459', N'92', 4),
    (N'31594', N'An Ninh', N'An Ninh', N'Xã An Ninh', N'An Ninh Commune', N'an_ninh', N'96411', N'92', 4),
    (N'31603', N'Mỹ Phước', N'My Phuoc', N'Xã Mỹ Phước', N'My Phuoc Commune', N'my_phuoc', N'96461', N'92', 4),
    (N'31615', N'An Thạnh', N'An Thanh', N'Xã An Thạnh', N'An Thanh Commune', N'an_thanh', N'96914', N'92', 4),
    (N'31633', N'Cù Lao Dung', N'Cu Lao Dung', N'Xã Cù Lao Dung', N'Cu Lao Dung Commune', N'cu_lao_dung', N'96915', N'92', 4),
    (N'31639', N'Long Phú', N'Long Phu', N'Xã Long Phú', N'Long Phu Commune', N'long_phu', N'96216', N'92', 4),
    (N'31645', N'Đại Ngãi', N'Dai Ngai', N'Xã Đại Ngãi', N'Dai Ngai Commune', N'dai_ngai', N'96209', N'92', 4),
    (N'31654', N'Trường Khánh', N'Truong Khanh', N'Xã Trường Khánh', N'Truong Khanh Commune', N'truong_khanh', N'96211', N'92', 4),
    (N'31666', N'Tân Thạnh', N'Tan Thanh', N'Xã Tân Thạnh', N'Tan Thanh Commune', N'tan_thanh', N'96214', N'92', 4),
    (N'31673', N'Trần Đề', N'Tran De', N'Xã Trần Đề', N'Tran De Commune', N'tran_de', N'96706', N'92', 4),
    (N'31675', N'Liêu Tú', N'Lieu Tu', N'Xã Liêu Tú', N'Lieu Tu Commune', N'lieu_tu', N'96711', N'92', 4),
    (N'31679', N'Lịch Hội Thượng', N'Lich Hoi Thuong', N'Xã Lịch Hội Thượng', N'Lich Hoi Thuong Commune', N'lich_hoi_thuong', N'96709', N'92', 4),
    (N'31684', N'Mỹ Xuyên', N'My Xuyen', N'Phường Mỹ Xuyên', N'My Xuyen Ward', N'my_xuyen', N'96118', N'92', 3),
    (N'31687', N'Tài Văn', N'Tai Van', N'Xã Tài Văn', N'Tai Van Commune', N'tai_van', N'96714', N'92', 4),
    (N'31699', N'Thạnh Thới An', N'Thanh Thoi An', N'Xã Thạnh Thới An', N'Thanh Thoi An Commune', N'thanh_thoi_an', N'96715', N'92', 4),
    (N'31708', N'Nhu Gia', N'Nhu Gia', N'Xã Nhu Gia', N'Nhu Gia Commune', N'nhu_gia', N'96619', N'92', 4),
    (N'31717', N'Hoà Tú', N'Hoa Tu', N'Xã Hoà Tú', N'Hoa Tu Commune', N'hoa_tu', N'96617', N'92', 4),
    (N'31723', N'Ngọc Tố', N'Ngoc To', N'Xã Ngọc Tố', N'Ngoc To Commune', N'ngoc_to', N'96612', N'92', 4),
    (N'31726', N'Gia Hoà', N'Gia Hoa', N'Xã Gia Hoà', N'Gia Hoa Commune', N'gia_hoa', N'96618', N'92', 4),
    (N'31732', N'Ngã Năm', N'Nga Nam', N'Phường Ngã Năm', N'Nga Nam Ward', N'nga_nam', N'96514', N'92', 3),
    (N'31741', N'Tân Long', N'Tan Long', N'Xã Tân Long', N'Tan Long Commune', N'tan_long', N'96513', N'92', 4),
    (N'31753', N'Mỹ Quới', N'My Quoi', N'Phường Mỹ Quới', N'My Quoi Ward', N'my_quoi', N'96510', N'92', 3),
    (N'31756', N'Phú Lộc', N'Phu Loc', N'Xã Phú Lộc', N'Phu Loc Commune', N'phu_loc', N'96556', N'92', 4),
    (N'31759', N'Lâm Tân', N'Lam Tan', N'Xã Lâm Tân', N'Lam Tan Commune', N'lam_tan', N'96560', N'92', 4),
    (N'31777', N'Vĩnh Lợi', N'Vinh Loi', N'Xã Vĩnh Lợi', N'Vinh Loi Commune', N'vinh_loi', N'96564', N'92', 4),
    (N'31783', N'Vĩnh Châu', N'Vinh Chau', N'Phường Vĩnh Châu', N'Vinh Chau Ward', N'vinh_chau', N'96816', N'92', 3),
    (N'31789', N'Khánh Hoà', N'Khanh Hoa', N'Phường Khánh Hoà', N'Khanh Hoa Ward', N'khanh_hoa', N'96811', N'92', 3),
    (N'31795', N'Vĩnh Hải', N'Vinh Hai', N'Xã Vĩnh Hải', N'Vinh Hai Commune', N'vinh_hai', N'96809', N'92', 4),
    (N'31804', N'Vĩnh Phước', N'Vinh Phuoc', N'Phường Vĩnh Phước', N'Vinh Phuoc Ward', N'vinh_phuoc', N'96813', N'92', 3),
    (N'31810', N'Lai Hoà', N'Lai Hoa', N'Xã Lai Hoà', N'Lai Hoa Commune', N'lai_hoa', N'96815', N'92', 4),
    (N'31825', N'Bạc Liêu', N'Bac Lieu', N'Phường Bạc Liêu', N'Bac Lieu Ward', N'bac_lieu', N'97116', N'96', 3),
    (N'31834', N'Vĩnh Trạch', N'Vinh Trach', N'Phường Vĩnh Trạch', N'Vinh Trach Ward', N'vinh_trach', N'97112', N'96', 3),
    (N'31840', N'Hiệp Thành', N'Hiep Thanh', N'Phường Hiệp Thành', N'Hiep Thanh Ward', N'hiep_thanh', N'97114', N'96', 3),
    (N'31843', N'Hồng Dân', N'Hong Dan', N'Xã Hồng Dân', N'Hong Dan Commune', N'hong_dan', N'97315', N'96', 4),
    (N'31849', N'Ninh Quới', N'Ninh Quoi', N'Xã Ninh Quới', N'Ninh Quoi Commune', N'ninh_quoi', N'97313', N'96', 4),
    (N'31858', N'Vĩnh Lộc', N'Vinh Loc', N'Xã Vĩnh Lộc', N'Vinh Loc Commune', N'vinh_loc', N'97307', N'96', 4),
    (N'31864', N'Ninh Thạnh Lợi', N'Ninh Thanh Loi', N'Xã Ninh Thạnh Lợi', N'Ninh Thanh Loi Commune', N'ninh_thanh_loi', N'97310', N'96', 4),
    (N'31867', N'Phước Long', N'Phuoc Long', N'Xã Phước Long', N'Phuoc Long Commune', N'phuoc_long', N'97406', N'96', 4),
    (N'31876', N'Vĩnh Phước', N'Vinh Phuoc', N'Xã Vĩnh Phước', N'Vinh Phuoc Commune', N'vinh_phuoc', N'97414', N'96', 4),
    (N'31882', N'Vĩnh Thanh', N'Vinh Thanh', N'Xã Vĩnh Thanh', N'Vinh Thanh Commune', N'vinh_thanh', N'97411', N'96', 4),
    (N'31885', N'Phong Hiệp', N'Phong Hiep', N'Xã Phong Hiệp', N'Phong Hiep Commune', N'phong_hiep', N'97415', N'96', 4),
    (N'31891', N'Hoà Bình', N'Hoa Binh', N'Xã Hoà Bình', N'Hoa Binh Commune', N'hoa_binh', N'97706', N'96', 4),
    (N'31894', N'Châu Thới', N'Chau Thoi', N'Xã Châu Thới', N'Chau Thoi Commune', N'chau_thoi', N'97206', N'96', 4),
    (N'31900', N'Vĩnh Lợi', N'Vinh Loi', N'Xã Vĩnh Lợi', N'Vinh Loi Commune', N'vinh_loi', N'97214', N'96', 4),
    (N'31906', N'Hưng Hội', N'Hung Hoi', N'Xã Hưng Hội', N'Hung Hoi Commune', N'hung_hoi', N'97209', N'96', 4),
    (N'31918', N'Vĩnh Mỹ', N'Vinh My', N'Xã Vĩnh Mỹ', N'Vinh My Commune', N'vinh_my', N'97714', N'96', 4),
    (N'31927', N'Vĩnh Hậu', N'Vinh Hau', N'Xã Vĩnh Hậu', N'Vinh Hau Commune', N'vinh_hau', N'97712', N'96', 4),
    (N'31942', N'Giá Rai', N'Gia Rai', N'Phường Giá Rai', N'Gia Rai Ward', N'gia_rai', N'97516', N'96', 3),
    (N'31951', N'Láng Tròn', N'Lang Tron', N'Phường Láng Tròn', N'Lang Tron Ward', N'lang_tron', N'97508', N'96', 3),
    (N'31957', N'Phong Thạnh', N'Phong Thanh', N'Xã Phong Thạnh', N'Phong Thanh Commune', N'phong_thanh', N'97517', N'96', 4),
    (N'31972', N'Gành Hào', N'Ganh Hao', N'Xã Gành Hào', N'Ganh Hao Commune', N'ganh_hao', N'97606', N'96', 4),
    (N'31975', N'Đông Hải', N'Dong Hai', N'Xã Đông Hải', N'Dong Hai Commune', N'dong_hai', N'97617', N'96', 4),
    (N'31985', N'Long Điền', N'Long Dien', N'Xã Long Điền', N'Long Dien Commune', N'long_dien', N'97611', N'96', 4),
    (N'31988', N'An Trạch', N'An Trach', N'Xã An Trạch', N'An Trach Commune', N'an_trach', N'97613', N'96', 4),
    (N'31993', N'Định Thành', N'Dinh Thanh', N'Xã Định Thành', N'Dinh Thanh Commune', N'dinh_thanh', N'97614', N'96', 4),
    (N'32002', N'An Xuyên', N'An Xuyen', N'Phường An Xuyên', N'An Xuyen Ward', N'an_xuyen', N'98113', N'96', 3),
    (N'32014', N'Lý Văn Lâm', N'Ly Van Lam', N'Phường Lý Văn Lâm', N'Ly Van Lam Ward', N'ly_van_lam', N'98121', N'96', 3),
    (N'32025', N'Tân Thành', N'Tan Thanh', N'Phường Tân Thành', N'Tan Thanh Ward', N'tan_thanh', N'98112', N'96', 3),
    (N'32041', N'Hoà Thành', N'Hoa Thanh', N'Phường Hoà Thành', N'Hoa Thanh Ward', N'hoa_thanh', N'98120', N'96', 3),
    (N'32044', N'Nguyễn Phích', N'Nguyen Phich', N'Xã Nguyễn Phích', N'Nguyen Phich Commune', N'nguyen_phich', N'98312', N'96', 4),
    (N'32047', N'U Minh', N'U Minh', N'Xã U Minh', N'U Minh Commune', N'u_minh', N'98314', N'96', 4),
    (N'32059', N'Khánh An', N'Khanh An', N'Xã Khánh An', N'Khanh An Commune', N'khanh_an', N'98313', N'96', 4),
    (N'32062', N'Khánh Lâm', N'Khanh Lam', N'Xã Khánh Lâm', N'Khanh Lam Commune', N'khanh_lam', N'98311', N'96', 4),
    (N'32065', N'Thới Bình', N'Thoi Binh', N'Xã Thới Bình', N'Thoi Binh Commune', N'thoi_binh', N'98206', N'96', 4),
    (N'32069', N'Biển Bạch', N'Bien Bach', N'Xã Biển Bạch', N'Bien Bach Commune', N'bien_bach', N'98211', N'96', 4),
    (N'32071', N'Trí Phải', N'Tri Phai', N'Xã Trí Phải', N'Tri Phai Commune', N'tri_phai', N'98207', N'96', 4),
    (N'32083', N'Tân Lộc', N'Tan Loc', N'Xã Tân Lộc', N'Tan Loc Commune', N'tan_loc', N'98216', N'96', 4),
    (N'32092', N'Hồ Thị Kỷ', N'Ho Thi Ky', N'Xã Hồ Thị Kỷ', N'Ho Thi Ky Commune', N'ho_thi_ky', N'98217', N'96', 4),
    (N'32095', N'Trần Văn Thời', N'Tran Van Thoi', N'Xã Trần Văn Thời', N'Tran Van Thoi Commune', N'tran_van_thoi', N'98406', N'96', 4),
    (N'32098', N'Sông Đốc', N'Song Doc', N'Xã Sông Đốc', N'Song Doc Commune', N'song_doc', N'98417', N'96', 4),
    (N'32104', N'Đá Bạc', N'Da Bac', N'Xã Đá Bạc', N'Da Bac Commune', N'da_bac', N'98419', N'96', 4),
    (N'32110', N'Khánh Bình', N'Khanh Binh', N'Xã Khánh Bình', N'Khanh Binh Commune', N'khanh_binh', N'98413', N'96', 4),
    (N'32119', N'Khánh Hưng', N'Khanh Hung', N'Xã Khánh Hưng', N'Khanh Hung Commune', N'khanh_hung', N'98409', N'96', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

INSERT INTO [dbo].[wards] ([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
SELECT src.[code], src.[name], src.[name_en], src.[full_name], src.[full_name_en], src.[code_name], src.[postal_code], src.[province_code], src.[administrative_unit_id]
FROM (VALUES
    (N'32128', N'Cái Nước', N'Cai Nuoc', N'Xã Cái Nước', N'Cai Nuoc Commune', N'cai_nuoc', N'98606', N'96', 4),
    (N'32134', N'Lương Thế Trân', N'Luong The Tran', N'Xã Lương Thế Trân', N'Luong The Tran Commune', N'luong_the_tran', N'98616', N'96', 4),
    (N'32137', N'Tân Hưng', N'Tan Hung', N'Xã Tân Hưng', N'Tan Hung Commune', N'tan_hung', N'98611', N'96', 4),
    (N'32140', N'Hưng Mỹ', N'Hung My', N'Xã Hưng Mỹ', N'Hung My Commune', N'hung_my', N'98613', N'96', 4),
    (N'32152', N'Đầm Dơi', N'Dam Doi', N'Xã Đầm Dơi', N'Dam Doi Commune', N'dam_doi', N'98706', N'96', 4),
    (N'32155', N'Tạ An Khương', N'Ta An Khuong', N'Xã Tạ An Khương', N'Ta An Khuong Commune', N'ta_an_khuong', N'98708', N'96', 4),
    (N'32161', N'Trần Phán', N'Tran Phan', N'Xã Trần Phán', N'Tran Phan Commune', N'tran_phan', N'98710', N'96', 4),
    (N'32167', N'Tân Thuận', N'Tan Thuan', N'Xã Tân Thuận', N'Tan Thuan Commune', N'tan_thuan', N'98721', N'96', 4),
    (N'32182', N'Quách Phẩm', N'Quach Pham', N'Xã Quách Phẩm', N'Quach Pham Commune', N'quach_pham', N'98716', N'96', 4),
    (N'32185', N'Thanh Tùng', N'Thanh Tung', N'Xã Thanh Tùng', N'Thanh Tung Commune', N'thanh_tung', N'98717', N'96', 4),
    (N'32188', N'Tân Tiến', N'Tan Tien', N'Xã Tân Tiến', N'Tan Tien Commune', N'tan_tien', N'98720', N'96', 4),
    (N'32191', N'Năm Căn', N'Nam Can', N'Xã Năm Căn', N'Nam Can Commune', N'nam_can', N'98806', N'96', 4),
    (N'32201', N'Đất Mới', N'Dat Moi', N'Xã Đất Mới', N'Dat Moi Commune', N'dat_moi', N'98810', N'96', 4),
    (N'32206', N'Tam Giang', N'Tam Giang', N'Xã Tam Giang', N'Tam Giang Commune', N'tam_giang', N'98812', N'96', 4),
    (N'32212', N'Cái Đôi Vàm', N'Cai Doi Vam', N'Xã Cái Đôi Vàm', N'Cai Doi Vam Commune', N'cai_doi_vam', N'98507', N'96', 4),
    (N'32214', N'Phú Mỹ', N'Phu My', N'Xã Phú Mỹ', N'Phu My Commune', N'phu_my', N'98512', N'96', 4),
    (N'32218', N'Phú Tân', N'Phu Tan', N'Xã Phú Tân', N'Phu Tan Commune', N'phu_tan', N'98511', N'96', 4),
    (N'32227', N'Nguyễn Việt Khái', N'Nguyen Viet Khai', N'Xã Nguyễn Việt Khái', N'Nguyen Viet Khai Commune', N'nguyen_viet_khai', N'98515', N'96', 4),
    (N'32236', N'Tân Ân', N'Tan An', N'Xã Tân Ân', N'Tan An Commune', N'tan_an', N'98914', N'96', 4),
    (N'32244', N'Phan Ngọc Hiển', N'Phan Ngoc Hien', N'Xã Phan Ngọc Hiển', N'Phan Ngoc Hien Commune', N'phan_ngoc_hien', N'98913', N'96', 4),
    (N'32248', N'Đất Mũi', N'Dat Mui', N'Xã Đất Mũi', N'Dat Mui Commune', N'dat_mui', N'98912', N'96', 4)
) AS src([code], [name], [name_en], [full_name], [full_name_en], [code_name], [postal_code], [province_code], [administrative_unit_id])
WHERE NOT EXISTS (SELECT 1 FROM [dbo].[wards] AS t WHERE t.[code] = src.[code]);

GO

/* ---------- [Stock_Receipts] (10 dòng) ---------- */
SET IDENTITY_INSERT [dbo].[Stock_Receipts] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[Stock_Receipts] WHERE [id] = 1)
    INSERT INTO [dbo].[Stock_Receipts] ([id], [supplier_id], [created_by], [order_date], [note], [deleted_at], [deleted_by], [previous_status]) VALUES (1, 1, N'admin123321', '2026-11-28T23:20:53', N'Nhập lô giày Nike Air Max đầu mùa', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Stock_Receipts] WHERE [id] = 2)
    INSERT INTO [dbo].[Stock_Receipts] ([id], [supplier_id], [created_by], [order_date], [note], [deleted_at], [deleted_by], [previous_status]) VALUES (2, 2, N'admin123321', '2026-11-30T23:20:53', N'Nhập áo chạy bộ Dri-FIT', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Stock_Receipts] WHERE [id] = 3)
    INSERT INTO [dbo].[Stock_Receipts] ([id], [supplier_id], [created_by], [order_date], [note], [deleted_at], [deleted_by], [previous_status]) VALUES (3, 3, N'admin123321', '2026-12-02T23:20:53', N'Nhập quần chạy bộ Adidas', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Stock_Receipts] WHERE [id] = 4)
    INSERT INTO [dbo].[Stock_Receipts] ([id], [supplier_id], [created_by], [order_date], [note], [deleted_at], [deleted_by], [previous_status]) VALUES (4, 4, N'admin123321', '2026-12-04T23:20:53', N'Nhập giày Adidas Ultraboost Light', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Stock_Receipts] WHERE [id] = 5)
    INSERT INTO [dbo].[Stock_Receipts] ([id], [supplier_id], [created_by], [order_date], [note], [deleted_at], [deleted_by], [previous_status]) VALUES (5, 5, N'admin123321', '2026-12-06T23:20:53', N'Nhập áo tập Puma Velocity', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Stock_Receipts] WHERE [id] = 6)
    INSERT INTO [dbo].[Stock_Receipts] ([id], [supplier_id], [created_by], [order_date], [note], [deleted_at], [deleted_by], [previous_status]) VALUES (6, 6, N'admin123321', '2026-12-08T23:20:53', N'Nhập balo thể thao Adidas', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Stock_Receipts] WHERE [id] = 7)
    INSERT INTO [dbo].[Stock_Receipts] ([id], [supplier_id], [created_by], [order_date], [note], [deleted_at], [deleted_by], [previous_status]) VALUES (7, 7, N'admin123321', '2026-12-10T23:20:53', N'Nhập đồng hồ GPS Garmin 265', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Stock_Receipts] WHERE [id] = 8)
    INSERT INTO [dbo].[Stock_Receipts] ([id], [supplier_id], [created_by], [order_date], [note], [deleted_at], [deleted_by], [previous_status]) VALUES (8, 8, N'admin123321', '2026-12-12T23:20:53', N'Nhập kính thể thao Oakley Prizm', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Stock_Receipts] WHERE [id] = 9)
    INSERT INTO [dbo].[Stock_Receipts] ([id], [supplier_id], [created_by], [order_date], [note], [deleted_at], [deleted_by], [previous_status]) VALUES (9, 9, N'admin123321', '2026-12-14T23:20:53', N'Nhập nón chạy bộ AeroBill', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Stock_Receipts] WHERE [id] = 10)
    INSERT INTO [dbo].[Stock_Receipts] ([id], [supplier_id], [created_by], [order_date], [note], [deleted_at], [deleted_by], [previous_status]) VALUES (10, 10, N'admin123321', '2026-12-15T23:20:53', N'Nhập vớ cổ cao Adidas Cushioned', NULL, NULL, NULL);
SET IDENTITY_INSERT [dbo].[Stock_Receipts] OFF;
DBCC CHECKIDENT (N'dbo.Stock_Receipts', RESEED) WITH NO_INFOMSGS;
GO

/* ---------- [Receipt_Products] (10 dòng) ---------- */
IF NOT EXISTS (SELECT 1 FROM [dbo].[Receipt_Products] WHERE [receipt_id] = 1 AND [variant_id] = 1)
    INSERT INTO [dbo].[Receipt_Products] ([receipt_id], [variant_id], [quantity], [price]) VALUES (1, 1, 20, 1850000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Receipt_Products] WHERE [receipt_id] = 2 AND [variant_id] = 4)
    INSERT INTO [dbo].[Receipt_Products] ([receipt_id], [variant_id], [quantity], [price]) VALUES (2, 4, 40, 580000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Receipt_Products] WHERE [receipt_id] = 3 AND [variant_id] = 7)
    INSERT INTO [dbo].[Receipt_Products] ([receipt_id], [variant_id], [quantity], [price]) VALUES (3, 7, 35, 510000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Receipt_Products] WHERE [receipt_id] = 4 AND [variant_id] = 10)
    INSERT INTO [dbo].[Receipt_Products] ([receipt_id], [variant_id], [quantity], [price]) VALUES (4, 10, 20, 2350000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Receipt_Products] WHERE [receipt_id] = 5 AND [variant_id] = 13)
    INSERT INTO [dbo].[Receipt_Products] ([receipt_id], [variant_id], [quantity], [price]) VALUES (5, 13, 50, 430000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Receipt_Products] WHERE [receipt_id] = 6 AND [variant_id] = 15)
    INSERT INTO [dbo].[Receipt_Products] ([receipt_id], [variant_id], [quantity], [price]) VALUES (6, 15, 30, 820000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Receipt_Products] WHERE [receipt_id] = 7 AND [variant_id] = 16)
    INSERT INTO [dbo].[Receipt_Products] ([receipt_id], [variant_id], [quantity], [price]) VALUES (7, 16, 15, 3900000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Receipt_Products] WHERE [receipt_id] = 8 AND [variant_id] = 17)
    INSERT INTO [dbo].[Receipt_Products] ([receipt_id], [variant_id], [quantity], [price]) VALUES (8, 17, 20, 2100000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Receipt_Products] WHERE [receipt_id] = 9 AND [variant_id] = 18)
    INSERT INTO [dbo].[Receipt_Products] ([receipt_id], [variant_id], [quantity], [price]) VALUES (9, 18, 45, 290000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Receipt_Products] WHERE [receipt_id] = 10 AND [variant_id] = 20)
    INSERT INTO [dbo].[Receipt_Products] ([receipt_id], [variant_id], [quantity], [price]) VALUES (10, 20, 80, 95000.00);
GO

/* ---------- [Invoices] (25 dòng) ---------- */
SET IDENTITY_INSERT [dbo].[Invoices] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 1)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (1, N'U1', '584c20a4-bb92-4bc1-ab70-10f7e779d71b', 'DELIVERED', N'Nguyễn Minh Quân', '0912345001', N'123 Lê Lợi, Phường Bến Nghé, TP. Hồ Chí Minh', NULL, NULL, 2500000.00, 0.00, 0.00, NULL, '2026-12-04T23:20:53', '2026-12-18T20:01:22', 'COD', 'PAID', '2026-12-04T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 2)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (2, N'U2', 'd7fdf603-5319-47bd-a250-f8bf244cfae7', 'DELIVERED', N'Trần Bảo Ngọc', '0912345002', N'45 Xuân Thủy, Phường Thảo Điền, TP. Hồ Chí Minh', NULL, NULL, 1700000.00, 0.00, 0.00, NULL, '2026-12-07T23:20:53', '2026-12-18T20:01:22', 'VNPAY', 'PAID', '2026-12-07T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 3)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (3, N'U3', '6b53c774-1530-478d-a7f0-6e4162fd2672', 'SHIPPING', N'Lê Hoàng Nam', '0912345003', N'88 Cầu Giấy, Phường Dịch Vọng, Hà Nội', NULL, NULL, 3200000.00, 0.00, 0.00, NULL, '2026-12-12T23:20:53', '2026-12-18T20:01:22', 'BANK_TRANSFER', 'PAID', '2026-12-12T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 4)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (4, N'U4', '13710d16-e9f8-4e54-aa17-c05c413aceb6', 'DELIVERED', N'Phạm Thanh Hà', '0912345004', N'210 Bạch Đằng, Phường Hải Châu 1, Đà Nẵng', NULL, NULL, 5000000.00, 0.00, 0.00, NULL, '2026-12-14T23:20:53', '2026-12-18T20:01:22', 'CARD', 'PAID', '2026-12-14T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 5)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (5, N'U5', '2381f8ee-cbe5-4fee-9c1b-0e7ba00f8624', 'DELIVERED', N'Hoàng Quốc Việt', '0912345005', N'19 Nguyễn Lương Bằng, Phường Tân Phong, TP. HCM', NULL, NULL, 1200000.00, 0.00, 0.00, NULL, '2026-12-15T23:20:53', '2026-12-18T20:01:22', 'COD', 'PAID', '2026-12-17T11:39:54');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 6)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (6, N'qa_user_tmp', 'a9510f69-b2c6-36c3-93bd-65628f18ef34', 'CANCELLED', N'QA Customer', '0988777661', N'123 Le Loi, Quan 1, TP.HCM', N'QA cancel test', 1, 5000000.00, 300000.00, 0.00, 1, '2026-12-17T11:15:11', '2026-12-18T20:01:22', 'COD', 'FAILED', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 7)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (7, N'dinh123321', 'e4a9c81d-5612-4b4a-a5be-295c5aa6dc3d', 'CANCELLED', N'Dinh “FPTU” Nguyễn Hoàng', '0293921311', N'123123, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh', N'1', NULL, 1500000.00, 0.00, 0.00, 2, '2026-12-17T12:15:30', '2026-12-18T20:01:22', 'COD', 'FAILED', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 8)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (8, N'dinh123321', 'b5f8ee8c-b070-4ad7-b3e7-6e177b56ff35', 'PENDING', N'Dinh “FPTU” Nguyễn Hoàng', '0293921311', N'23444444, Phường Hàng Bạc, Quận Hoàn Kiếm, Hà Nội', N'2344444444', NULL, 150000.00, 0.00, 30000.00, NULL, '2026-12-17T12:18:41', '2026-12-18T20:01:22', 'CARD', 'PAID', '2026-12-17T12:18:41');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 9)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (9, N'dinh123321', 'df9d9f36-cf9e-4012-90ef-0b14a66f6d82', 'SHIPPING', N'dinh123321', '0394383812', N'siuuuuuuuuuuuuuuuuuuuuu, Chưa cập nhật, Việt Nam, Phường Mai Dịch, Quận Cầu Giấy, Hà Nội', N'', NULL, 15800000.00, 0.00, 0.00, NULL, '2026-12-17T19:03:24', '2026-12-18T20:01:22', 'COD', 'UNPAID', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 10)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (10, N'dinh123321', '56618034-f767-4aed-8cb5-8c057087f68c', 'PENDING', N'dinh123321', '0394383812', N'siuuuuuuuuuuuuuuuuuuuuu, Chưa cập nhật, Việt Nam, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh', N'', NULL, 1500000.00, 0.00, 0.00, NULL, '2026-12-17T22:41:28', '2026-12-18T20:01:22', 'COD', 'UNPAID', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 11)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (11, N'dinh123321', 'e6a96750-4089-4e6b-8832-cf7f3a8912e1', 'PENDING', N'dinh123321', '0394383812', N'siuuuuuuuuuuuuuuuuuuuuu, Chưa cập nhật, Việt Nam, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh', N'', NULL, 1500000.00, 0.00, 0.00, NULL, '2026-12-17T22:43:42', '2026-12-18T20:01:22', 'COD', 'UNPAID', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 12)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (12, N'admin123321', '79ea8f32-64b3-4616-9a23-2a481270d551', 'PENDING', N'dinh123', '0389307257', N'123123, Phường Hàng Bạc, Quận Hoàn Kiếm, Hà Nội', N'ugugu', NULL, 150000.00, 0.00, 30000.00, NULL, '2026-12-18T13:14:30', '2026-12-18T20:01:22', 'COD', 'UNPAID', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 13)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (13, N'nhdinhdev03', '04cd3b68-ba2a-4bf2-9b41-63adf0f8263a', 'PENDING', N'dkinh', '0929392912', N'ssssssssssss, Phường An Bình, Thành phố Cần Thơ', N'saaaaaaaaaa', NULL, 3900000.00, 0.00, 0.00, NULL, '2026-12-18T13:52:40', '2026-12-18T20:01:22', 'COD', 'UNPAID', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 14)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (14, N'nhdinhdev03', '7209e6fb-b21c-4473-b1d8-adb0a2a2a933', 'CANCELLED', N'dkinh', '0929392912', N'ssssssssssss, Phường An Bình, Thành phố Cần Thơ', N'hết hàng', NULL, 1200000.00, 0.00, 0.00, 2, '2026-12-18T18:50:29', '2026-12-18T20:01:22', 'COD', 'FAILED', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 15)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (15, N'dinh123321', '63898af5-1d2f-413f-aabc-abe33153ab39', 'PENDING', N'dinh123321', '0394383812', N'siuuuuuuuuuuuuuuuuuuuuu, Phường Bố Hạ, Thành phố Bắc Ninh', N'sssssss | Voucher: STYLESTORE15 (-450000đ)', 2, 3000000.00, 450000.00, 0.00, NULL, '2026-12-19T00:42:16', '2026-12-18T20:01:22', 'COD', 'UNPAID', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 16)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (16, N'nhdinhdev03', '76c02619-1666-475e-9329-532c0769f47d', 'PENDING', N'dkinh', '0929392912', N'ssssssssssss, Phường An Bình, Thành phố Cần Thơ', N'', NULL, 450000.00, 0.00, 30000.00, NULL, '2026-12-19T00:42:56', '2026-12-18T20:01:22', 'COD', 'UNPAID', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 17)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (17, N'stylestoresupport', '704fdc9d-3dc1-43f5-9a65-8a168706086e', 'PENDING', N'StyleStore Support', '0389307257', N'123123, Phường Bồng Lai, Thành phố Bắc Ninh', N'sssssssss', NULL, 1500000.00, 0.00, 0.00, NULL, '2026-12-19T00:47:30', '2026-12-18T20:01:22', 'VNPAY', 'PAID', '2026-12-19T00:47:31');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 18)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (18, N'dinh123321', '6493e810-c779-4936-9b5c-d42645aa1d59', 'PENDING', N'dinh123321', '0394383812', N'siuuuuuuuuuuuuuuuuuuuuu, Phường Bố Hạ, Thành phố Bắc Ninh', N'sssssss | Voucher: STYLESTORE15 (-500000đ)', 2, 10350000.00, 500000.00, 0.00, NULL, '2026-12-19T01:22:25', '2026-12-18T20:01:22', 'COD', 'UNPAID', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 19)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (19, N'dinh123321', '349c350c-fed3-437a-b0af-50d797c82ea9', 'PENDING', N'dinh123321', '0394383812', N'siuuuuuuuuuuuuuuuuuuuuu, Phường Bố Hạ, Thành phố Bắc Ninh', N'sssssss | Voucher: DSCDCS1 (-320000đ)', 4, 6400000.00, 320000.00, 0.00, NULL, '2026-12-19T01:29:51', '2026-12-18T20:01:22', 'COD', 'UNPAID', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 20)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (20, N'dinh123321', '9c22187b-1593-4dca-8158-fd69d2e0be50', 'PENDING', N'dinh123321', '0394383812', N'siuuuuuuuuuuuuuuuuuuuuu, Phường Bố Hạ, Thành phố Bắc Ninh', N'sssssss', NULL, 5150000.00, 0.00, 0.00, NULL, '2026-12-19T02:27:25', '2026-12-18T20:01:22', 'COD', 'UNPAID', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 21)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (21, N'dinh123321', '02bf6c81-1ce9-40a9-b7c8-bbfa0839c5d0', 'PENDING', N'dinh123321', '0394383812', N'siuuuuuuuuuuuuuuuuuuuuu, Phường Bố Hạ, Thành phố Bắc Ninh', N'sssssss | Voucher: DINHMUI2027 (-1000000đ)', 3, 9300000.00, 1000000.00, 0.00, NULL, '2026-12-19T02:51:14', '2026-12-18T20:01:22', 'COD', 'UNPAID', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 22)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (22, N'dinh123321', '7d722f27-2241-4f45-9341-923bd7a7b12a', 'PENDING', N'dinh123321', '0394383812', N'siuuuuuuuuuuuuuuuuuuuuu, Phường Bố Hạ, Thành phố Bắc Ninh', N'sssssss', NULL, 450000.00, 0.00, 30000.00, NULL, '2026-12-19T03:47:28', '2026-12-19T03:47:28', 'MOMO', 'PENDING', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 23)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (23, N'dinh123321', 'bab20806-9a14-4cc8-be7d-c9722bcabf09', 'PENDING', N'dinh123321', '0394383812', N'siuuuuuuuuuuuuuuuuuuuuu, Phường Bố Hạ, Thành phố Bắc Ninh', N'sssssss', NULL, 1550000.00, 0.00, 0.00, NULL, '2026-12-19T04:03:39', '2026-12-19T04:03:39', 'COD', 'UNPAID', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 24)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (24, N'dinh123321', 'e43f3a08-fd1f-4399-a736-6c66ec366839', 'PENDING', N'dinh123321', '0394383812', N'siuuuuuuuuuuuuuuuuuuuuu, Phường Bố Hạ, Thành phố Bắc Ninh', N'sssssss', NULL, 4650000.00, 0.00, 0.00, NULL, '2026-12-19T04:04:58', '2026-12-19T04:04:58', 'COD', 'UNPAID', NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoices] WHERE [id] = 25)
    INSERT INTO [dbo].[Invoices] ([id], [user_id], [idempotency_key], [status], [recipient_name], [recipient_phone], [shipping_address], [note], [voucher_id], [subtotal], [discount_amount], [shipping_fee], [cancel_reason_id], [order_date], [updated_at], [payment_method], [payment_status], [paid_at]) VALUES (25, N'dinh123321', '2f949328-a3a3-4e96-b652-1fb41cf98db6', 'PENDING', N'dinh123321', '0394383812', N'siuuuuuuuuuuuuuuuuuuuuu, Phường Bố Hạ, Thành phố Bắc Ninh', N'sssssss', NULL, 3100000.00, 0.00, 0.00, NULL, '2026-12-19T04:10:54', '2026-12-19T04:10:54', 'COD', 'UNPAID', NULL);
SET IDENTITY_INSERT [dbo].[Invoices] OFF;
DBCC CHECKIDENT (N'dbo.Invoices', RESEED) WITH NO_INFOMSGS;
GO

/* ---------- [Detailed_Invoices] (30 dòng) ---------- */
SET IDENTITY_INSERT [dbo].[Detailed_Invoices] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 1)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (1, 1, 2, N'Giày Nike Air Max Pulse', 'SS-NK-AM-41-BLK', N'41', N'Đen', 1, 2500000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 2)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (2, 2, 4, N'Áo Nike Dri-FIT Run Division', 'SS-NK-DF-M-BLK', N'M', N'Đen', 2, 850000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 3)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (3, 3, 10, N'Giày Adidas Ultraboost Light', 'SS-AD-UB-41-BLK', N'41', N'Đen', 1, 3200000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 4)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (4, 4, 16, N'Đồng hồ Garmin Forerunner 265', 'SS-GM-265-FS-BLK', N'Freesize', N'Đen', 1, 5000000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 5)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (5, 5, 15, N'Balo Adidas 4ATHLTS Camper', 'SS-AD-BP-FS-BLK', N'Freesize', N'Đen', 1, 1200000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 6)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (6, 6, 1, N'Giày Nike Air Max Pulse', 'SS-NK-AM-40-BLK', N'40', N'Đen', 2, 2500000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 7)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (7, 7, 24, N'123', 'SS-123-40-TRANG', N'40', N'Trắng', 1, 1500000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 8)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (8, 8, 22, N'Vớ Cổ Cao Adidas Cushioned 3S', 'SS-10-M', N'M', NULL, 1, 150000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 9)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (9, 9, 9, N'Giày Adidas Ultraboost Light', 'SS-AD-UB-40-WHT', N'40', N'Trắng', 4, 3200000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 10)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (10, 9, 24, N'123', 'SS-123-40-TRANG', N'40', N'Trắng', 2, 1500000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 11)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (11, 10, 24, N'123', 'SS-123-40-TRANG', N'40', N'Trắng', 1, 1500000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 12)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (12, 11, 24, N'123', 'SS-123-40-TRANG', N'40', N'Trắng', 1, 1500000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 13)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (13, 12, 22, N'Vớ Cổ Cao Adidas Cushioned 3S', 'SS-10-M', N'M', NULL, 1, 150000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 14)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (14, 13, 15, N'Balo Adidas 4ATHLTS Camper', 'SS-AD-BP-FS-BLK', N'Freesize', N'Đen', 3, 1200000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 15)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (15, 13, 22, N'Vớ Cổ Cao Adidas Cushioned 3S', 'SS-10-M', N'M', NULL, 2, 150000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 16)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (16, 14, 15, N'Balo Adidas 4ATHLTS Camper', 'SS-AD-BP-FS-BLK', N'Freesize', N'Đen', 1, 1200000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 17)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (17, 15, 24, N'123', 'SS-123-40-TRANG', N'40', N'Trắng', 2, 1500000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 18)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (18, 16, 18, N'Nón Nike Dri-FIT AeroBill', 'SS-NK-CP-FS-BLK', N'Freesize', N'Đen', 1, 450000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 19)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (19, 17, 24, N'123', 'SS-123-40-TRANG', N'40', N'Trắng', 1, 1500000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 20)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (20, 18, 17, N'Kính Oakley Sutro Lite Prizm', 'SS-OK-SL-FS-BLK', N'Freesize', N'Đen', 3, 3000000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 21)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (21, 18, 18, N'Nón Nike Dri-FIT AeroBill', 'SS-NK-CP-FS-BLK', N'Freesize', N'Đen', 3, 450000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 22)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (22, 19, 9, N'Giày Adidas Ultraboost Light', 'SS-AD-UB-40-WHT', N'40', N'Trắng', 2, 3200000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 23)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (23, 20, 12, N'Áo Puma Velocity Nitro Tee', 'SS-PM-VN-S-WHT', N'S', N'Trắng', 1, 650000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 24)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (24, 20, 24, N'123', 'SS-123-40-TRANG', N'40', N'Trắng', 3, 1500000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 25)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (25, 21, 25, N'123', 'SS-11-41-TRANG', N'41', N'Xám', 6, 1550000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 26)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (26, 22, 18, N'Nón Nike Dri-FIT AeroBill', 'SS-NK-CP-FS-BLK', N'Freesize', N'Đen', 1, 450000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 27)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (27, 23, 25, N'123', 'SS-11-41-TRANG', N'41', N'Xám', 1, 1550000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 28)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (28, 24, 25, N'123', 'SS-11-41-TRANG', N'41', N'Xám', 3, 1550000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 29)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (29, 25, 1, N'Giày Nike Air Max Pulse', 'SS-NK-AM-40-BLK', N'40', N'Đen', 1, 2500000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Detailed_Invoices] WHERE [id] = 30)
    INSERT INTO [dbo].[Detailed_Invoices] ([id], [invoice_id], [variant_id], [product_name], [sku], [size_name], [color_name], [quantity], [unit_price]) VALUES (30, 25, 22, N'Vớ Cổ Cao Adidas Cushioned 3S', 'SS-10-M', N'M', NULL, 4, 150000.00);
SET IDENTITY_INSERT [dbo].[Detailed_Invoices] OFF;
DBCC CHECKIDENT (N'dbo.Detailed_Invoices', RESEED) WITH NO_INFOMSGS;
GO

/* ---------- [Invoice_Status_History] (33 dòng) ---------- */
SET IDENTITY_INSERT [dbo].[Invoice_Status_History] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 1)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (1, 1, 'DELIVERED', N'U1', '2026-12-04T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 2)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (2, 2, 'DELIVERED', N'U2', '2026-12-07T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 3)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (3, 3, 'SHIPPING', N'U3', '2026-12-12T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 4)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (4, 4, 'CONFIRMED', N'U4', '2026-12-14T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 5)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (5, 5, 'PENDING', N'U5', '2026-12-15T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 6)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (6, 6, 'PENDING', N'qa_user_tmp', '2026-12-17T11:15:11');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 7)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (7, 6, 'CANCELLED', N'qa_user_tmp', '2026-12-17T11:15:11');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 8)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (8, 5, 'SHIPPING', N'dinh123321', '2026-12-17T11:39:34');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 9)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (9, 4, 'SHIPPING', N'dinh123321', '2026-12-17T11:39:35');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 10)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (10, 5, 'DELIVERED', N'dinh123321', '2026-12-17T11:39:54');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 11)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (11, 4, 'DELIVERED', N'dinh123321', '2026-12-17T11:39:56');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 12)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (12, 7, 'PENDING', N'dinh123321', '2026-12-17T12:15:30');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 13)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (13, 7, 'CANCELLED', N'dinh123321', '2026-12-17T12:16:32');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 14)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (14, 8, 'PENDING', N'dinh123321', '2026-12-17T12:18:41');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 15)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (15, 9, 'PENDING', N'dinh123321', '2026-12-17T19:03:24');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 16)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (16, 9, 'SHIPPING', N'dinh123321', '2026-12-17T21:45:41');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 17)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (17, 10, 'PENDING', N'dinh123321', '2026-12-17T22:41:28');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 18)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (18, 11, 'PENDING', N'dinh123321', '2026-12-17T22:43:42');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 19)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (19, 12, 'PENDING', N'admin123321', '2026-12-18T13:14:30');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 20)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (20, 13, 'PENDING', N'nhdinhdev03', '2026-12-18T13:52:40');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 21)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (21, 14, 'PENDING', N'nhdinhdev03', '2026-12-18T18:50:29');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 22)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (22, 14, 'CANCELLED', N'dinh123321', '2026-12-18T19:41:40');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 23)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (23, 15, 'PENDING', N'dinh123321', '2026-12-19T00:42:16');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 24)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (24, 16, 'PENDING', N'nhdinhdev03', '2026-12-19T00:42:56');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 25)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (25, 17, 'PENDING', N'stylestoresupport', '2026-12-19T00:47:31');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 26)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (26, 18, 'PENDING', N'dinh123321', '2026-12-19T01:22:25');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 27)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (27, 19, 'PENDING', N'dinh123321', '2026-12-19T01:29:51');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 28)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (28, 20, 'PENDING', N'dinh123321', '2026-12-19T02:27:25');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 29)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (29, 21, 'PENDING', N'dinh123321', '2026-12-19T02:51:14');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 30)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (30, 22, 'PENDING', N'dinh123321', '2026-12-19T03:47:28');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 31)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (31, 23, 'PENDING', N'dinh123321', '2026-12-19T04:03:39');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 32)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (32, 24, 'PENDING', N'dinh123321', '2026-12-19T04:04:58');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Invoice_Status_History] WHERE [id] = 33)
    INSERT INTO [dbo].[Invoice_Status_History] ([id], [invoice_id], [status], [changed_by], [changed_at]) VALUES (33, 25, 'PENDING', N'dinh123321', '2026-12-19T04:10:54');
SET IDENTITY_INSERT [dbo].[Invoice_Status_History] OFF;
DBCC CHECKIDENT (N'dbo.Invoice_Status_History', RESEED) WITH NO_INFOMSGS;
GO

/* ---------- [Inventory_Transactions] (45 dòng) ---------- */
SET IDENTITY_INSERT [dbo].[Inventory_Transactions] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 1)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (1, 1, 20, 'RECEIPT', 1, NULL, '2026-11-28T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 2)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (2, 4, 40, 'RECEIPT', 2, NULL, '2026-11-30T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 3)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (3, 7, 35, 'RECEIPT', 3, NULL, '2026-12-02T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 4)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (4, 10, 20, 'RECEIPT', 4, NULL, '2026-12-04T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 5)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (5, 13, 50, 'RECEIPT', 5, NULL, '2026-12-06T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 6)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (6, 15, 30, 'RECEIPT', 6, NULL, '2026-12-08T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 7)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (7, 16, 15, 'RECEIPT', 7, NULL, '2026-12-10T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 8)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (8, 17, 20, 'RECEIPT', 8, NULL, '2026-12-12T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 9)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (9, 18, 45, 'RECEIPT', 9, NULL, '2026-12-14T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 10)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (10, 20, 80, 'RECEIPT', 10, NULL, '2026-12-15T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 11)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (11, 2, -1, 'SALE', NULL, 1, '2026-12-04T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 12)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (12, 4, -2, 'SALE', NULL, 2, '2026-12-07T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 13)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (13, 10, -1, 'SALE', NULL, 3, '2026-12-12T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 14)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (14, 16, -1, 'SALE', NULL, 4, '2026-12-14T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 15)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (15, 15, -1, 'SALE', NULL, 5, '2026-12-15T23:20:53');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 18)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (18, 1, -2, 'SALE', NULL, 6, '2026-12-17T11:15:11');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 19)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (19, 1, 2, 'CANCEL', NULL, 6, '2026-12-17T11:15:11');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 20)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (20, 20, 1, 'ADJUST', NULL, NULL, '2026-12-17T11:20:12');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 21)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (21, 24, 10, 'ADJUST', NULL, NULL, '2026-12-17T11:32:51');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 22)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (22, 24, -1, 'SALE', NULL, 7, '2026-12-17T12:15:30');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 23)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (23, 24, 1, 'CANCEL', NULL, 7, '2026-12-17T12:16:32');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 24)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (24, 22, -1, 'SALE', NULL, 8, '2026-12-17T12:18:41');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 25)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (25, 9, -4, 'SALE', NULL, 9, '2026-12-17T19:03:24');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 26)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (26, 24, -2, 'SALE', NULL, 9, '2026-12-17T19:03:24');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 27)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (27, 24, -1, 'SALE', NULL, 10, '2026-12-17T22:41:28');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 28)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (28, 24, -1, 'SALE', NULL, 11, '2026-12-17T22:43:42');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 29)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (29, 22, -1, 'SALE', NULL, 12, '2026-12-18T13:14:30');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 30)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (30, 15, -3, 'SALE', NULL, 13, '2026-12-18T13:52:40');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 31)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (31, 22, -2, 'SALE', NULL, 13, '2026-12-18T13:52:40');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 32)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (32, 15, -1, 'SALE', NULL, 14, '2026-12-18T18:50:29');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 33)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (33, 15, 1, 'CANCEL', NULL, 14, '2026-12-18T19:41:40');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 34)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (34, 24, -2, 'SALE', NULL, 15, '2026-12-19T00:42:16');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 35)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (35, 18, -1, 'SALE', NULL, 16, '2026-12-19T00:42:56');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 36)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (36, 24, -1, 'SALE', NULL, 17, '2026-12-19T00:47:31');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 37)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (37, 17, -3, 'SALE', NULL, 18, '2026-12-19T01:22:25');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 38)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (38, 18, -3, 'SALE', NULL, 18, '2026-12-19T01:22:25');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 39)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (39, 9, -2, 'SALE', NULL, 19, '2026-12-19T01:29:51');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 40)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (40, 12, -1, 'SALE', NULL, 20, '2026-12-19T02:27:25');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 41)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (41, 24, -3, 'SALE', NULL, 20, '2026-12-19T02:27:25');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 42)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (42, 25, -6, 'SALE', NULL, 21, '2026-12-19T02:51:14');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 43)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (43, 18, -1, 'SALE', NULL, 22, '2026-12-19T03:47:28');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 44)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (44, 25, -1, 'SALE', NULL, 23, '2026-12-19T04:03:39');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 45)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (45, 25, -3, 'SALE', NULL, 24, '2026-12-19T04:04:58');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 46)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (46, 1, -1, 'SALE', NULL, 25, '2026-12-19T04:10:54');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Inventory_Transactions] WHERE [id] = 47)
    INSERT INTO [dbo].[Inventory_Transactions] ([id], [variant_id], [change_qty], [reason], [receipt_id], [invoice_id], [created_at]) VALUES (47, 22, -4, 'SALE', NULL, 25, '2026-12-19T04:10:54');
SET IDENTITY_INSERT [dbo].[Inventory_Transactions] OFF;
DBCC CHECKIDENT (N'dbo.Inventory_Transactions', RESEED) WITH NO_INFOMSGS;
GO

/* ---------- [Comments] (7 dòng) ---------- */
SET IDENTITY_INSERT [dbo].[Comments] ON;
IF NOT EXISTS (SELECT 1 FROM [dbo].[Comments] WHERE [id] = 1)
    INSERT INTO [dbo].[Comments] ([id], [product_id], [user_id], [parent_id], [detailed_invoice_id], [rating], [content], [like_count], [is_hidden], [created_at], [deleted_at], [deleted_by], [previous_status]) VALUES (1, 1, N'U1', NULL, NULL, 5, N'Đệm Air Max cực êm, chạy 10km không bị mỏi gót chân, form ôm vừa vặn.', 4, 0, '2026-12-09T23:20:53', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Comments] WHERE [id] = 2)
    INSERT INTO [dbo].[Comments] ([id], [product_id], [user_id], [parent_id], [detailed_invoice_id], [rating], [content], [like_count], [is_hidden], [created_at], [deleted_at], [deleted_by], [previous_status]) VALUES (2, 2, N'U2', NULL, NULL, 5, N'Vải siêu nhẹ và thoáng, tập cường độ cao mồ hôi khô rất nhanh.', 3, 0, '2026-12-10T23:20:53', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Comments] WHERE [id] = 3)
    INSERT INTO [dbo].[Comments] ([id], [product_id], [user_id], [parent_id], [detailed_invoice_id], [rating], [content], [like_count], [is_hidden], [created_at], [deleted_at], [deleted_by], [previous_status]) VALUES (3, 4, N'U3', NULL, NULL, 5, N'Đế Light BOOST bật nảy tốt, bám đường chắc chắn ngay cả khi trời mưa.', 6, 0, '2026-12-12T23:20:53', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Comments] WHERE [id] = 4)
    INSERT INTO [dbo].[Comments] ([id], [product_id], [user_id], [parent_id], [detailed_invoice_id], [rating], [content], [like_count], [is_hidden], [created_at], [deleted_at], [deleted_by], [previous_status]) VALUES (4, 7, N'U4', NULL, NULL, 5, N'Màn hình AMOLED sắc nét dưới nắng, bắt GPS cực nhanh và pin bền.', 5, 0, '2026-12-14T23:20:53', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Comments] WHERE [id] = 6)
    INSERT INTO [dbo].[Comments] ([id], [product_id], [user_id], [parent_id], [detailed_invoice_id], [rating], [content], [like_count], [is_hidden], [created_at], [deleted_at], [deleted_by], [previous_status]) VALUES (6, 11, N'dinh123321', NULL, NULL, 5, N'khi nao co hang lai', 0, 0, '2026-12-19T18:46:11', NULL, NULL, NULL);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Comments] WHERE [id] = 8)
    INSERT INTO [dbo].[Comments] ([id], [product_id], [user_id], [parent_id], [detailed_invoice_id], [rating], [content], [like_count], [is_hidden], [created_at], [deleted_at], [deleted_by], [previous_status]) VALUES (8, 11, N'dinh123321', NULL, NULL, 1, N'ccccccccccccccccc', 0, 1, '2026-12-19T18:52:16', '2026-12-19T18:52:38.4534469', N'dinh123321', N'false');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Comments] WHERE [id] = 7)
    INSERT INTO [dbo].[Comments] ([id], [product_id], [user_id], [parent_id], [detailed_invoice_id], [rating], [content], [like_count], [is_hidden], [created_at], [deleted_at], [deleted_by], [previous_status]) VALUES (7, 11, N'dinh123321', 6, NULL, NULL, N'tuan sau ạ', 0, 0, '2026-12-19T18:51:47', NULL, NULL, NULL);
SET IDENTITY_INSERT [dbo].[Comments] OFF;
DBCC CHECKIDENT (N'dbo.Comments', RESEED) WITH NO_INFOMSGS;
GO

PRINT N'Hoàn tất nạp dữ liệu khởi tạo ProductShop (DULIEU.sql).';
GO
