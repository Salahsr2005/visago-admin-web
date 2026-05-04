import React, { useRef, useState } from 'react';
import { UploadSimple, X, Image as ImageIcon } from '@phosphor-icons/react';
import { ClayButton } from './ClayButton';
import { cn } from '@/lib/utils';

interface ImageUploadProps {
  value?: string | File | null;
  onChange: (file: File | null) => void;
  label?: string;
  className?: string;
  aspectRatio?: 'video' | 'square' | 'portrait';
}

export const ImageUpload: React.FC<ImageUploadProps> = ({
  value,
  onChange,
  label,
  className,
  aspectRatio = 'video',
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(
    typeof value === 'string' ? value : null
  );

  const handleFile = (file: File | null) => {
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      onChange(file);
    } else {
      setPreview(null);
      onChange(null);
    }
  };

  const onSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    handleFile(file);
  };

  const clear = (e: React.MouseEvent) => {
    e.stopPropagation();
    handleFile(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const ratioClass = {
    video: 'aspect-video',
    square: 'aspect-square',
    portrait: 'aspect-[3/4]',
  }[aspectRatio];

  return (
    <div className={cn('space-y-2', className)}>
      {label && <label className="text-sm font-medium pr-1 block">{label}</label>}
      <div
        onClick={() => inputRef.current?.click()}
        className={cn(
          'relative group cursor-pointer overflow-hidden rounded-[24px] bg-clay-surface shadow-clay-card-inset border-2 border-transparent transition-all duration-300 hover:shadow-clay-card flex items-center justify-center',
          ratioClass
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onSelect}
        />

        {preview ? (
          <>
            <img src={preview} alt="Preview" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
              <ClayButton
                variant="danger"
                size="sm"
                icon={<X weight="bold" size={16} />}
                onClick={clear}
              >
                إزالة
              </ClayButton>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-3 clay-text-secondary group-hover:text-primary transition-colors">
            <div className="w-12 h-12 rounded-2xl bg-clay-base shadow-clay-pill flex items-center justify-center mb-1 group-hover:scale-110 transition-transform duration-300">
              <UploadSimple weight="duotone" size={24} />
            </div>
            <div className="text-center">
              <p className="text-sm font-semibold">اضغط لرفع صورة</p>
              <p className="text-[10px] opacity-70">PNG, JPG up to 5MB</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
