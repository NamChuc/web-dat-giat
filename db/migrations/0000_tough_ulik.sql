CREATE TABLE "don_hang" (
	"id" serial PRIMARY KEY NOT NULL,
	"ma_goi" varchar(20) NOT NULL,
	"kg_uoc" integer NOT NULL,
	"do_trang" boolean DEFAULT false NOT NULL,
	"khu_vuc" varchar(50) NOT NULL,
	"gio_nhan" timestamp with time zone NOT NULL,
	"gio_giao" timestamp with time zone NOT NULL,
	"sdt" varchar(16) NOT NULL,
	"ghi_chu" text,
	"kg_tinh" integer NOT NULL,
	"tien_giat" integer NOT NULL,
	"phu_phi" integer NOT NULL,
	"phi_giao" integer NOT NULL,
	"tong" integer NOT NULL,
	"tao_luc" timestamp with time zone DEFAULT now() NOT NULL
);
