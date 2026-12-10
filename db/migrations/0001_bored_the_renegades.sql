CREATE TABLE "nhan_vien" (
	"id" serial PRIMARY KEY NOT NULL,
	"ten_dang_nhap" varchar(50) NOT NULL,
	"mat_khau_bam" text NOT NULL,
	"tao_luc" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "nhan_vien_ten_dang_nhap_unique" UNIQUE("ten_dang_nhap")
);
